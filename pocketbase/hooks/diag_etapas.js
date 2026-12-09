// DIAGNÓSTICO TEMPORÁRIO — Onda 1 do CRM. APAGAR depois de ler.
// Só contagens agregadas. Nenhum dado de cliente.
routerAdd('GET', '/backend/v1/diag-etapas-0970394834019153cc60242092b427fc', (e) => {
  const porEtapa = {}
  const porFunil = {}
  let semFunil = 0
  let semEtapa = 0
  let divergentes = 0
  let total = 0

  let recs = []
  try {
    recs = $app.findRecordsByFilter('v1_deals', '', '', 0, 0)
  } catch (err) {
    return e.json(500, { erro: String(err) })
  }

  total = recs.length
  for (let i = 0; i < recs.length; i++) {
    const r = recs[i]
    const etapa = r.getString('etapa_id') || '(vazio)'
    const stage = r.getString('stage') || '(vazio)'
    const funil = r.getString('funil_id')
    porEtapa[etapa] = (porEtapa[etapa] || 0) + 1
    porFunil[funil ? funil.slice(-6) : '(sem funil)'] =
      (porFunil[funil ? funil.slice(-6) : '(sem funil)'] || 0) + 1
    if (!funil) semFunil++
    if (!r.getString('etapa_id')) semEtapa++
    if ((stage === 'won' && etapa !== 'won') || (stage === 'lost' && etapa !== 'lost'))
      divergentes++
  }

  return e.json(200, { total, porEtapa, porFunil, semFunil, semEtapa, divergentes })
})
