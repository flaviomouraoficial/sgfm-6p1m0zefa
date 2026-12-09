// DIAGNÓSTICO TEMPORÁRIO — Onda 1 do CRM. APAGAR depois de ler.
// Só contagens e combinações de campos do próprio funil. Nenhum dado de cliente.
routerAdd('GET', '/backend/v1/diag-etapas-0970394834019153cc60242092b427fc', (e) => {
  const res = {
    vaziosPorStage: {},
    comFechadoEm: 0,
    comFechadoEmPorEtapa: {},
    porFunilETapa: {},
    valorSemEtapa: 0,
  }

  let recs = []
  try {
    recs = $app.findRecordsByFilter('v1_deals', '', '', 0, 0)
  } catch (err) {
    return e.json(500, { erro: String(err) })
  }

  for (let i = 0; i < recs.length; i++) {
    const r = recs[i]
    const etapa = r.getString('etapa_id') || '(vazio)'
    const stage = r.getString('stage') || '(vazio)'
    const funil = r.getString('funil_id') || '(sem funil)'
    const fechado = r.getString('fechado_em')

    if (!r.getString('etapa_id')) {
      res.vaziosPorStage[stage] = (res.vaziosPorStage[stage] || 0) + 1
      res.valorSemEtapa += Number(r.get('value')) || 0
    }

    if (fechado) {
      res.comFechadoEm++
      res.comFechadoEmPorEtapa[etapa] = (res.comFechadoEmPorEtapa[etapa] || 0) + 1
    }

    const chave = funil === '(sem funil)' ? '(sem funil)' : funil.slice(-6) + ':' + etapa
    res.porFunilETapa[chave] = (res.porFunilETapa[chave] || 0) + 1
  }

  return e.json(200, res)
})
