// DIAGNÓSTICO TEMPORÁRIO — Onda 1 do CRM. APAGAR depois de ler.
// Lê os negócios e conta em JS. Devolve SÓ contagens agregadas: nenhum nome,
// e-mail, telefone ou valor sai daqui.
routerAdd('GET', '/backend/v1/diag-etapas-0970394834019153cc60242092b427fc', (e) => {
  const res = { porEtapa: {}, paresResultado: {}, semFunil: 0, total: 0 }

  let recs = []
  try {
    recs = $app.findRecordsByFilter('v1_deals', '', '', 0, 0)
  } catch (err) {
    return e.json(500, { erro: String(err) })
  }

  res.total = recs.length
  for (let i = 0; i < recs.length; i++) {
    const r = recs[i]
    const etapa = r.getString('etapa_id') || '(vazio)'
    const stage = r.getString('stage') || '(vazio)'
    if (!r.getString('funil_id')) res.semFunil++

    res.porEtapa[etapa] = (res.porEtapa[etapa] || 0) + 1

    if (stage === 'won' || stage === 'lost' || etapa === 'won' || etapa === 'lost') {
      const chave = stage + ' / ' + etapa
      res.paresResultado[chave] = (res.paresResultado[chave] || 0) + 1
    }
  }

  return e.json(200, res)
})
