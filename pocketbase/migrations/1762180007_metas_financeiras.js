/// <reference path="../pb_data/types.d.ts" />
// 1762180007 — Metas financeiras: nova coleção v1_metas_financeiras (uma linha por
// ano/mês), com metas de faturamento, despesa, custo e margem. Escrita só para
// admin; leitura para qualquer usuário autenticado. Idempotente como semente:
// migra os dados do forecasts_store/settings_store legados (apenas valores > 0)
// para o ano corrente, sem inventar dados.
migrate(
  (app) => {
    let col
    try {
      col = app.findCollectionByNameOrId('v1_metas_financeiras')
    } catch (_) {
      col = new Collection({
        name: 'v1_metas_financeiras',
        type: 'base',
        listRule: "@request.auth.id != ''",
        viewRule: "@request.auth.id != ''",
        createRule: "@request.auth.role = 'admin'",
        updateRule: "@request.auth.role = 'admin'",
        deleteRule: "@request.auth.role = 'admin'",
        fields: [
          { name: 'ano', type: 'number', required: true, onlyInt: true },
          { name: 'mes', type: 'number', required: true, onlyInt: true, min: 1, max: 12 },
          { name: 'meta_faturamento', type: 'number' },
          { name: 'meta_despesa', type: 'number' },
          { name: 'meta_custo', type: 'number' },
          { name: 'meta_margem_percentual', type: 'number' },
          { name: 'criado_por', type: 'relation', collectionId: '_pb_users_auth_', maxSelect: 1 },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE UNIQUE INDEX idx_metas_financeiras_ano_mes ON v1_metas_financeiras (ano, mes)',
        ],
      })
      app.save(col)
      col = app.findCollectionByNameOrId('v1_metas_financeiras')
    }

    // Semente idempotente: migra o que estiver salvo nos registros legados
    // (forecasts_store.data e settings_store.data.annualRevenueTarget).
    // Valores zero/nulos NÃO criam meta — evita inventar dados.
    let metaAnual = 0
    try {
      const settings = app.findRecordsByFilter('settings_store', '', '', 1, 0)
      if (settings.length > 0) {
        const data = settings[0].get('data') || {}
        metaAnual = Number(data.annualRevenueTarget) || 0
      }
    } catch (_) {}

    let previstos = []
    try {
      const forecastRecs = app.findRecordsByFilter('forecasts_store', '', '', 1, 0)
      if (forecastRecs.length > 0) {
        previstos = forecastRecs[0].get('data') || []
      }
    } catch (_) {}

    const anoAtual = new Date().getFullYear()
    const porMes = {}
    for (const f of previstos || []) {
      const mesStr = typeof f.month === 'string' ? f.month : ''
      const partes = mesStr.split('-')
      if (partes.length !== 2) continue
      const ano = parseInt(partes[0], 10)
      const mes = parseInt(partes[1], 10)
      if (isNaN(ano) || isNaN(mes) || mes < 1 || mes > 12) continue
      porMes[ano + '-' + mes] = {
        ano: ano,
        mes: mes,
        receita: Number(f.expectedIncome) || 0,
        despesa: Number(f.expectedExpense) || 0,
      }
    }

    const temAnoCorrente = (previstos || []).some((f) => {
      const partes = (typeof f.month === 'string' ? f.month : '').split('-')
      return partes.length === 2 && parseInt(partes[0], 10) === anoAtual
    })

    // Se não houver previsão mensal do ano corrente, semeia janeiro com o total
    // anual dividido (meta anual preservada como registro de janeiro).
    const mesesComDados = Object.keys(porMes).filter((k) => {
      const p = porMes[k]
      return p.receita > 0 || p.despesa > 0
    })

    const criarOuAtualizar = (ano, mes, fat, desp, custo) => {
      const existentes = app.findRecordsByFilter(
        'v1_metas_financeiras',
        'ano = ' + ano + ' && mes = ' + mes,
        '',
        1,
        0,
      )
      if (existentes.length > 0) {
        const rec = existentes[0]
        if (fat > 0) rec.set('meta_faturamento', fat)
        if (desp > 0) rec.set('meta_despesa', desp)
        if (custo > 0) rec.set('meta_custo', custo)
        app.save(rec)
      } else {
        const rec = new Record(col)
        rec.set('ano', ano)
        rec.set('mes', mes)
        rec.set('meta_faturamento', fat)
        rec.set('meta_despesa', desp)
        rec.set('meta_custo', custo)
        rec.set('meta_margem_percentual', 0)
        app.save(rec)
      }
    }

    if (mesesComDados.length > 0) {
      for (const k of mesesComDados) {
        const p = porMes[k]
        criarOuAtualizar(p.ano, p.mes, p.receita, p.despesa, 0)
      }
    } else if (metaAnual > 0 && !temAnoCorrente) {
      // Sem previsões mensais úteis: preserva a meta anual como meta de faturamento
      // do mês 1 do ano corrente (não inventa os outros meses).
      criarOuAtualizar(anoAtual, 1, metaAnual, 0, 0)
    }
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('v1_metas_financeiras')
      app.delete(col)
    } catch (_) {}
  },
)
