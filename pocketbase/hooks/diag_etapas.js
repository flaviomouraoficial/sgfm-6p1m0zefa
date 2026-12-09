// DIAGNÓSTICO TEMPORÁRIO — Onda 1 do CRM. Apagar depois de ler o resultado.
//
// Só LÊ e registra contagens no log. Não altera dado nenhum.
// Serve para provar, com número, que:
//   1. não sobrou negócio com stage e etapa_id discordando em resultado;
//   2. quantos negócios existem em cada etapa.
onBootstrap((e) => {
  e.next()
  try {
    const linhas = $app
      .db()
      .newQuery(
        'SELECT stage, etapa_id, COUNT(*) AS qtd FROM v1_deals GROUP BY stage, etapa_id ORDER BY qtd DESC',
      )
      .all()
    $app.logger().info('DIAG_ETAPAS inicio')
    for (let i = 0; i < linhas.length; i++) {
      $app
        .logger()
        .info(
          'DIAG_ETAPAS par',
          'stage',
          String(linhas[i].get('stage') || '(vazio)'),
          'etapa',
          String(linhas[i].get('etapa_id') || '(vazio)'),
          'qtd',
          Number(linhas[i].get('qtd')) || 0,
        )
    }

    const total = $app.db().newQuery('SELECT COUNT(*) AS qtd FROM v1_deals').one()
    $app.logger().info('DIAG_ETAPAS total', 'qtd', Number(total.get('qtd')) || 0)

    const divergentes = $app
      .db()
      .newQuery(
        'SELECT COUNT(*) AS qtd FROM v1_deals WHERE ' +
          "(stage = 'won' AND (etapa_id IS NULL OR etapa_id <> 'won')) OR " +
          "(stage = 'lost' AND (etapa_id IS NULL OR etapa_id <> 'lost'))",
      )
      .one()
    $app.logger().info('DIAG_ETAPAS divergentes', 'qtd', Number(divergentes.get('qtd')) || 0)

    const semFunil = $app
      .db()
      .newQuery("SELECT COUNT(*) AS qtd FROM v1_deals WHERE funil_id IS NULL OR funil_id = ''")
      .one()
    $app.logger().info('DIAG_ETAPAS sem_funil', 'qtd', Number(semFunil.get('qtd')) || 0)

    $app.logger().info('DIAG_ETAPAS fim')
  } catch (err) {
    $app.logger().error('DIAG_ETAPAS erro', 'err', err && err.message ? err.message : String(err))
  }
})
