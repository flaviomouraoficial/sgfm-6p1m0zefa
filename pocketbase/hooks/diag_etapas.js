// DIAGNÓSTICO TEMPORÁRIO — Onda 1 do CRM. APAGAR depois de ler.
//
// Substitui o bootstrap (que não persiste log) por uma rota com caminho
// aleatório. Devolve SÓ contagens agregadas: nenhum nome, e-mail, valor ou
// qualquer dado de cliente. Não escreve nada.
routerAdd('GET', '/backend/v1/diag-etapas-0970394834019153cc60242092b427fc', (c) => {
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
    return c.json(500, { erro: err && err.message ? err.message : String(err) })
  }

  const total = $app.db().newQuery('SELECT COUNT(*) AS qtd FROM v1_deals').one()
  const divergentes = $app
    .db()
    .newQuery(
      'SELECT COUNT(*) AS qtd FROM v1_deals WHERE ' +
        "(stage = 'won' AND (etapa_id IS NULL OR etapa_id <> 'won')) OR " +
        "(stage = 'lost' AND (etapa_id IS NULL OR etapa_id <> 'lost'))",
    )
    .one()
  const semFunil = $app
    .db()
    .newQuery("SELECT COUNT(*) AS qtd FROM v1_deals WHERE funil_id IS NULL OR funil_id = ''")
    .one()
  const funis = $app.db().newQuery('SELECT id, nome, tipo FROM v1_crm_funis').all()

  return c.json(200, {
    total: Number(total.get('qtd')) || 0,
    divergentes: Number(divergentes.get('qtd')) || 0,
    sem_funil: Number(semFunil.get('qtd')) || 0,
    pares: pares,
    funis: funis.map((f) => ({
      id: String(f.get('id')),
      nome: String(f.get('nome')),
      tipo: String(f.get('tipo')),
    })),
  })
})
