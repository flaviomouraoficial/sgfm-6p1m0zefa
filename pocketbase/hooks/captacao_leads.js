///
/// POST público /backend/v1/captacao
/// Formulário público de captação de leads (/captacao).
/// Grava o contato em v1_contatos e cria um negócio (deal) na primeira
/// etapa do funil correspondente ao interesse escolhido.
///
routerAdd('POST', '/backend/v1/captacao', (e) => {
  const req = e.request
  const dados = (() => {
    try {
      return JSON.parse(req.body() || '{}')
    } catch (_) {
      return {}
    }
  })()

  const nome = String(dados.nome || '').trim()
  const email = String(dados.email || '').trim()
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

  const consentimento = !!dados.consentimento
  if (!consentimento) {
    return e.json(400, {
      error: 'É necessário aceitar o uso dos dados (LGPD) para continuar.',
    })
  }

  // Funil: livro/palestra/treinamento → B2C; mentoria/consultoria → B2B
  const tipoFunil = interesse === 'mentoria' || interesse === 'consultoria' ? 'b2b' : 'b2c'

  let leadId = ''
  let dealId = ''

  try {
    // 1. Contato
    const contatosCol = $app.findCollectionByNameOrId('v1_contatos')
    const contato = new Record(contatosCol)
    contato.set('nome', nome)
    contato.set('empresa', empresa)
    contato.set('email', email)
    contato.set('whatsapp', whatsapp)
    contato.set('data_captura', new Date().toISOString())
    contato.set('lgpd_consent', true)
    contato.set('lgpd_consent_date', new Date().toISOString())
    contato.set('notes', mensagem)
    $app.save(contato)
    leadId = contato.id

    // 2. Deal na primeira etapa do funil correspondente
    const funis = $app.findRecordsByFilter(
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
    const etapas = Array.isArray(funil.get('etapas_json')) ? funil.get('etapas_json') : []
    const primeiraEtapa = etapas.length > 0 ? String(etapas[0].id || '') : ''

    const agora = new Date().toISOString()
    const dealsCol = $app.findCollectionByNameOrId('v1_deals')
    const deal = new Record(dealsCol)
    deal.set('title', nome + ' — ' + interesse)
    deal.set('clientName', nome)
    deal.set('value', 0)
    deal.set('stage', 'lead')
    deal.set('funil_id', funil.id)
    deal.set('etapa_id', primeiraEtapa)
    deal.set('phone', whatsapp)
    deal.set('email', email)
    deal.set('notes', mensagem)
    deal.set('fechado_em', null)
    $app.save(deal)
    dealId = deal.id

    return e.json(200, {
      ok: true,
      lead_id: leadId,
      deal_id: dealId,
      funil: tipoFunil,
    })
  } catch (err) {
    console.error('[captacao] erro: ' + err)
    return e.json(500, { error: 'Erro interno ao registrar o lead.' })
  }
})
