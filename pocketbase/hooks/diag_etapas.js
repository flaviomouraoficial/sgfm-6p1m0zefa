// DIAGNÓSTICO TEMPORÁRIO — Onda 1 do CRM. APAGAR depois de ler.
//
// Rota com caminho aleatório. Devolve SÓ contagens agregadas: nenhum nome,
// e-mail, valor ou qualquer dado de cliente. Não escreve nada.
routerAdd('GET', '/backend/v1/diag-etapas-0970394834019153cc60242092b427fc', (e) => {
  function contar(sql) {
    const linhas = $app.db().newQuery(sql).all()
    if (!linhas.length) return 0
    return Number(linhas[0].get('qtd')) || 0
  }

  const pares = []
  try {
    const linhas = $app
      .db()
      .newQuery(
        'SELECT stage, etapa_id, COUNT(*) AS qtd FROM v1_deals GROUP BY stage, etapa_id ORDER BY qtd DESC',
      )
      .all()
    for (let i = 0; i < linhas.length; i++) {
      pares.push({
        stage: String(linhas[i].get('stage') || ''),
        etapa_id: String(linhas[i].get('etapa_id') || ''),
        qtd: Number(linhas[i].get('qtd')) || 0,
      })
    }
  } catch (err) {
    return e.json(500, { erro: err && err.message ? err.message : String(err) })
  }

  const funis = []
  try {
    const fs = $app.db().newQuery('SELECT id, nome, tipo, ativo FROM v1_crm_funis').all()
    for (let i = 0; i < fs.length; i++) {
      funis.push({
        id: String(fs[i].get('id')),
        nome: String(fs[i].get('nome')),
        tipo: String(fs[i].get('tipo')),
      })
    }
  } catch (_) {}

  return e.json(200, {
    total: contar('SELECT COUNT(*) AS qtd FROM v1_deals'),
    divergentes: contar(
      'SELECT COUNT(*) AS qtd FROM v1_deals WHERE ' +
        "(stage = 'won' AND (etapa_id IS NULL OR etapa_id <> 'won')) OR " +
        "(stage = 'lost' AND (etapa_id IS NULL OR etapa_id <> 'lost'))",
    ),
    sem_funil: contar(
      "SELECT COUNT(*) AS qtd FROM v1_deals WHERE funil_id IS NULL OR funil_id = ''",
    ),
    ganhos: contar("SELECT COUNT(*) AS qtd FROM v1_deals WHERE etapa_id = 'won'"),
    perdidos: contar("SELECT COUNT(*) AS qtd FROM v1_deals WHERE etapa_id = 'lost'"),
    pares: pares,
    funis: funis,
  })
})
