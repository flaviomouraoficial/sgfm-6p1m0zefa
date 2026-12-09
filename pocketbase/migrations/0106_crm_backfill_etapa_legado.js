// 0106 — CRM Onda 1: negócio antigo sem etapa ganha etapa, e entra no funil certo.
//
// ACHADO (09/12/2026)
// 37 negócios do funil antigo têm `stage = 'lead'` e `etapa_id` vazio. O hook
// deals_normaliza_etapa.js resolve isso no próximo save — mas só no próximo
// save. Enquanto ninguém abrir e salvar cada um, eles continuam fora da contagem
// por etapa (a tela mostra pela coluna, mas o Painel Comercial e qualquer
// relatório por etapa os perdem).
//
// O QUE FAZ
// Para cada negócio sem `etapa_id` cujo `stage` é um valor legado conhecido:
//   1. deriva a etapa do stage (lead → prospeccao, contact → reuniao, ...);
//   2. vincula ao funil "B2B Consultivo" (pelo nome — há dois funis b2b);
//   3. mantém o `stage` como está, porque ele já é o valor derivado correto.
//
// Negócio sem etapa E sem stage reconhecido fica intocado e vai para o log.
//
// Idempotente: rodar de novo não muda nada.
migrate(
  (app) => {
    const log = app.logger()

    const STAGE_PARA_ETAPA = {
      lead: 'prospeccao',
      contact: 'reuniao',
      proposal: 'proposta',
      negotiation: 'negociacao',
      won: 'won',
      lost: 'lost',
    }

    let funilPrincipalId = ''
    try {
      const f = app.findFirstRecordByData('v1_crm_funis', 'nome', 'B2B Consultivo')
      funilPrincipalId = f.id
    } catch (_) {
      log.warn('0106: funil "B2B Consultivo" não encontrado — nada a fazer')
      return
    }

    let deals = []
    try {
      deals = app.findRecordsByFilter('v1_deals', '', '', 0, 0)
    } catch (err) {
      log.error('0106: não foi possível ler os negócios', 'err', String(err))
      return
    }

    let preenchidos = 0
    let vinculados = 0
    let ignorados = 0

    for (let i = 0; i < deals.length; i++) {
      const d = deals[i]
      if (d.getString('etapa_id')) continue

      const stage = d.getString('stage')
      const etapa = STAGE_PARA_ETAPA[stage]
      if (!etapa) {
        ignorados++
        log.info('0106: negócio sem etapa e sem stage conhecido', 'dealId', d.id, 'stage', stage)
        continue
      }

      let mudou = false
      d.set('etapa_id', etapa)
      preenchidos++
      mudou = true

      if (!d.getString('funil_id') && funilPrincipalId) {
        d.set('funil_id', funilPrincipalId)
        vinculados++
        mudou = true
      }

      if (mudou) {
        try {
          app.save(d)
        } catch (err) {
          log.error('0106: falha ao salvar negócio', 'dealId', d.id, 'err', String(err))
        }
      }
    }

    log.info(
      '0106: concluído',
      'etapasPreenchidas',
      preenchidos,
      'vinculadosAoFunil',
      vinculados,
      'ignorados',
      ignorados,
    )
  },
  (app) => {
    // Sem reversão: apagar a etapa derivada devolveria o negócio à contagem
    // errada. O dado derivado é o correto.
  },
)
