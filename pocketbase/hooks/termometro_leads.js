///
/// POST público /backend/v1/termometro
/// Formulário público /termometro (Termômetro da Liderança, sem login).
/// Grava a resposta completa em v1_termometro_respostas (createRule público).
///
routerAdd('POST', '/backend/v1/termometro', (e) => {
  const dados = e.requestInfo().body || {}

  const nome = String(dados.nome || '').trim()
  const email = String(dados.email || '')
    .trim()
    .toLowerCase()
  const whatsapp = String(dados.whatsapp || '').trim()
  const segmento = String(dados.segmento || '').trim()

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
    const col = $app.findCollectionByNameOrId('v1_termometro_respostas')
    const rec = new Record(col)
    rec.set('nome', nome)
    rec.set('email', email)
    if (whatsapp) rec.set('whatsapp', whatsapp)
    if (segmento) rec.set('segmento', segmento)
    rec.set('contexto', JSON.stringify(dados.contexto || {}))
    rec.set('avaliacao', JSON.stringify(dados.avaliacao || {}))
    if (dados.bloco6 !== undefined && dados.bloco6 !== null) {
      rec.set('bloco6', JSON.stringify(dados.bloco6))
    }
    rec.set('respostasAbertas', JSON.stringify(dados.respostasAbertas || {}))
    if (Array.isArray(dados.pontuacaoBlocos)) {
      rec.set('pontuacaoBlocos', JSON.stringify(dados.pontuacaoBlocos))
    }
    rec.set('pontuacaoFinal', Number(dados.pontuacaoFinal))
    rec.set('classificacao', String(dados.classificacao || 'Sem classificação'))
    if (
      dados.notaBloco6 !== undefined &&
      dados.notaBloco6 !== null &&
      !isNaN(Number(dados.notaBloco6))
    ) {
      rec.set('notaBloco6', Number(dados.notaBloco6))
    }
    rec.set('data', dados.data || agora)
    $app.save(rec)

    return e.json(200, { ok: true, id: rec.id })
  } catch (err) {
    console.error('[termometro] erro ao gravar: ' + err)
    return e.json(500, { error: 'Erro interno ao registrar o diagnóstico.' })
  }
})
