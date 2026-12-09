// DIAGNÓSTICO TEMPORÁRIO — Onda 1 do CRM. APAGAR depois de ler.
routerAdd('GET', '/backend/v1/diag-etapas-0970394834019153cc60242092b427fc', (e) => {
  const funis = []
  try {
    const fs = $app.findRecordsByFilter('v1_crm_funis', '', '', 0, 0)
    for (let i = 0; i < fs.length; i++) {
      const f = fs[i]
      let etapas = []
      try {
        const cru = f.getString('etapas_json')
        etapas = cru ? JSON.parse(cru) : []
      } catch (_) {}
      funis.push({
        id: f.id.slice(-6),
        nome: f.getString('nome'),
        tipo: f.getString('tipo'),
        ativo: !!f.get('ativo'),
        etapas: etapas.map(function (x) {
          return String((x && x.id) || '')
        }),
      })
    }
  } catch (err) {
    return e.json(500, { erro: String(err) })
  }
  return e.json(200, { funis: funis })
})
