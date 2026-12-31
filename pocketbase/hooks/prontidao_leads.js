///
/// POST público /backend/v1/prontidao
/// Formulário público /prontidao (Prontidão da Equipe, sem login).
/// Grava a resposta completa em v1_prontidao_respostas (createRule público).
///
routerAdd('POST', '/backend/v1/prontidao', (e) => {
  const dados = e.requestInfo().body || {}

  const nome = String(dados.nome || '').trim()
  const email = String(dados.email || '')
    .trim()
    .toLowerCase()
  const whatsapp = String(dados.whatsapp || '').trim()
  const empresa = String(dados.empresa || '').trim()

  if (!nome) {
    return e.json(400, { error: 'Informe seu nome.' })
  }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return e.json(400, { error: 'Informe um e-mail válido.' })
  }
  if (
    dados.pontuacaoFinal === undefined ||
    dados.pontuacaoFinal === null ||
    isNaN(Number(dados.pontuacaoFinal))
  ) {
    return e.json(400, { error: 'Pontuação final inválida.' })
  }

  const agora = new Date().toISOString()

  try {
    const col = $app.findCollectionByNameOrId('v1_prontidao_respostas')
    const rec = new Record(col)
    rec.set('nome', nome)
    rec.set('email', email)
    if (whatsapp) rec.set('whatsapp', whatsapp)
    if (empresa) rec.set('empresa', empresa)
    rec.set('respostas', JSON.stringify(dados.respostas || {}))
    rec.set('respostasAbertas', JSON.stringify(dados.respostasAbertas || {}))
    rec.set('pontuacaoDimensoes', JSON.stringify(dados.pontuacaoDimensoes || {}))
    rec.set('pontuacaoFinal', Number(dados.pontuacaoFinal))
    rec.set('classificacao', String(dados.classificacao || 'Sem classificação'))
    rec.set('data', dados.data || agora)
    $app.save(rec)

    return e.json(200, { ok: true, id: rec.id })
  } catch (err) {
    console.error('[prontidao] erro ao gravar: ' + err)
    return e.json(500, { error: 'Erro interno ao registrar o diagnóstico.' })
  }
})
