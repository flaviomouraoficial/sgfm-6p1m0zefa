// DIAGNÓSTICO TEMPORÁRIO — Onda 1 do CRM. APAGAR depois de ler.
// Passo 2: testa cada consulta isoladamente para achar a que falha.
routerAdd('GET', '/backend/v1/diag-etapas-0970394834019153cc60242092b427fc', (e) => {
  const res = {}
  function tentar(nome, sql) {
    try {
      const linhas = $app.db().newQuery(sql).all()
      const saida = []
      for (let i = 0; i < linhas.length; i++) {
        const l = linhas[i]
        saida.push({ stage: l.get('stage'), etapa_id: l.get('etapa_id'), qtd: l.get('qtd') })
      }
      res[nome] = { ok: true, linhas: saida }
    } catch (err) {
      res[nome] = { ok: false, erro: err && err.message ? err.message : String(err) }
    }
  }
  tentar('total', 'SELECT COUNT(*) AS qtd FROM v1_deals')
  tentar('grupo', 'SELECT stage, etapa_id, COUNT(*) AS qtd FROM v1_deals GROUP BY stage, etapa_id')
  tentar('funis', 'SELECT id, nome, tipo FROM v1_crm_funis')
  return e.json(200, res)
})
