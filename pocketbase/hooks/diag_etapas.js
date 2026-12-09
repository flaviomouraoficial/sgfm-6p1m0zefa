// DIAGNÓSTICO TEMPORÁRIO — Onda 1 do CRM. APAGAR depois de ler.
// Passo 1: confirmar que a rota responde. Sem consulta ao banco.
routerAdd('GET', '/backend/v1/diag-etapas-0970394834019153cc60242092b427fc', (e) => {
  return e.json(200, { ok: true, versao: 'probe' })
})
