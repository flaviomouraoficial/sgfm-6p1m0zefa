///
/// POST público /backend/v1/captacao
/// Formulário público de captação de leads (/captacao).
/// Grava o contato em v1_contatos e cria um negócio (deal) na primeira
/// etapa do funil correspondente ao interesse escolhido.
///
/// CORREÇÃO 08/12/2026: a versão anterior lia o corpo com `e.request.body()`,
/// que NÃO devolve os campos enviados. Isso fazia `nome` chegar sempre vazio e
/// o endpoint respondia 400 "Informe seu nome." para QUALQUER envio — nenhum
/// lead entrava pelo formulário. Agora usa `e.requestInfo().body`, como os
/// demais hooks públicos (public_book_slot.js e public_assessment_submit.js).
routerAdd('POST', '/backend/v1/captacao', (e) => {
  const dados = e.requestInfo().body || {}

  const nome = String(dados.nome || '').trim()
  const email = String(dados.email || '')
    .trim()
    .toLowerCase()
  const whatsapp = String(dados.whatsapp || '').trim()
  const empresa = String(dados.empresa || '').trim()
  const mensagem = String(dados.mensagem || '').trim()
  const interesse = String(dados.interesse || '').trim()

  if (!nome) {
    return e.json(400, { error: 'Informe seu nome.' })
  }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return e.json(400, { error: 'Informe um e-mail válido.' })
  }
  if (!interesse) {
    return e.json(400, { error: 'Selecione o interesse.' })
  }

  const INTERESSES = ['livro', 'palestra', 'treinamento', 'mentoria', 'consultoria']
  if (!INTERESSES.includes(interesse)) {
    return e.json(400, { error: 'Interesse inválido.' })
  }

  const consentimento = dados.consentimento === true || dados.consentimento === 'true'
  if (!consentimento) {
    return e.json(400, {
      error: 'É necessário aceitar o uso dos dados (LGPD) para continuar.',
    })
  }

  // Funil: livro/palestra/treinamento → B2C; mentoria/consultoria → B2B
  const tipoFunil = interesse === 'mentoria' || interesse === 'consultoria' ? 'b2b' : 'b2c'

  // Empresa principal da Trend: todo contato e negócio precisa dela,
  // senão o negócio nasce solto no funil.
  let empresaTrendId = ''
  try {
    const principais = $app.findRecordsByFilter('v1_empresas', 'is_principal = true', '', 1, 0)
    if (principais.length > 0) empresaTrendId = principais[0].id
  } catch (_) {}

  const agora = new Date().toISOString()

  try {
    return $app.runInTransaction((txApp) => {
      // 1. Contato — reaproveita se o mesmo e-mail já estiver na base
      const contatosCol = txApp.findCollectionByNameOrId('v1_contatos')
      let contato = null
      try {
        contato = txApp.findFirstRecordByData('v1_contatos', 'email', email)
      } catch (_) {
        contato = null
      }

      if (!contato) {
        contato = new Record(contatosCol)
        contato.set('data_captura', agora)
      }
      contato.set('nome', nome)
      contato.set('email', email)
      if (empresa) contato.set('empresa', empresa)
      if (whatsapp) contato.set('whatsapp', whatsapp)
      contato.set('lgpd_consent', true)
      contato.set('lgpd_consent_date', agora)
      if (empresaTrendId) contato.set('empresa_id', empresaTrendId)
      txApp.save(contato)
      const leadId = contato.id

      // 2. Negócio na primeira etapa do funil correspondente
      const funis = txApp.findRecordsByFilter(
        'v1_crm_funis',
        'tipo = {:tipo} && ativo = true',
        'created',
        1,
        0,
        { tipo: tipoFunil },
      )
      if (funis.length === 0) {
        return e.json(200, {
          ok: true,
          lead_id: leadId,
          deal_id: '',
          aviso: 'Lead registrado; funil de destino não encontrado.',
        })
      }
      const funil = funis[0]
      // No VM do PocketBase um campo JSON volta como objeto Go, não como array JS:
      // Array.isArray() dá false e .length não existe, então a etapa ficava vazia
      // e o negócio nascia fora do kanban. Lemos o texto cru e parseamos.
      let etapas = []
      try {
        const bruto = funil.getString('etapas_json')
        etapas = bruto ? JSON.parse(bruto) : []
      } catch (_) {
        etapas = []
      }
      if (!etapas || typeof etapas !== 'object') etapas = []
      const primeiraEtapa = etapas.length > 0 ? String(etapas[0].id || '') : ''

      // Não cria negócio duplicado se este e-mail já tem negócio aberto no mesmo funil
      let dealExistente = null
      try {
        const abertos = txApp.findRecordsByFilter(
          'v1_deals',
          "email = {:email} && funil_id = {:funil} && stage != 'lost' && stage != 'won'",
          '-created',
          1,
          0,
          { email: email, funil: funil.id },
        )
        if (abertos.length > 0) dealExistente = abertos[0]
      } catch (_) {
        dealExistente = null
      }

      const notas =
        'Origem: formulário /captacao · Interesse: ' +
        interesse +
        (empresa ? ' · Empresa: ' + empresa : '') +
        (mensagem ? ' · Mensagem: ' + mensagem : '')

      if (dealExistente) {
        // Já existe conversa aberta: registra o novo contato na nota, sem duplicar
        const notaAnterior = dealExistente.getString('notes') || ''
        const carimbo = agora.substring(0, 10)
        dealExistente.set(
          'notes',
          (notaAnterior ? notaAnterior + '\n' : '') + carimbo + ' — ' + notas,
        )
        txApp.save(dealExistente)
        return e.json(200, {
          ok: true,
          lead_id: leadId,
          deal_id: dealExistente.id,
          funil: tipoFunil,
          duplicado: true,
        })
      }

      const dealsCol = txApp.findCollectionByNameOrId('v1_deals')
      const deal = new Record(dealsCol)
      deal.set('title', nome + ' — ' + interesse)
      deal.set('clientName', nome)
      deal.set('value', 0)
      deal.set('stage', 'lead')
      deal.set('funil_id', funil.id)
      if (primeiraEtapa) deal.set('etapa_id', primeiraEtapa)
      if (whatsapp) deal.set('phone', whatsapp)
      deal.set('email', email)
      deal.set('notes', notas)
      if (empresaTrendId) deal.set('empresa_id', empresaTrendId)
      txApp.save(deal)

      return e.json(200, {
        ok: true,
        lead_id: leadId,
        deal_id: deal.id,
        funil: tipoFunil,
      })
    })
  } catch (err) {
    console.error('[captacao] erro: ' + err)
    return e.json(500, { error: 'Erro interno ao registrar o lead.' })
  }
})
