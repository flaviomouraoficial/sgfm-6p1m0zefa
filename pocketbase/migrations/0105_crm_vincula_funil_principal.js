// 0105 — CRM Onda 1: negócio antigo entra no funil certo, não em "um" funil.
//
// POR QUE
// A coleção v1_crm_funis tem DOIS funis do tipo 'b2b': "B2B Consultivo" e
// "Social Selling". Qualquer regra que busque "o funil b2b" sem qualificar pode
// jogar um negócio no funil errado — e no radar comercial isso vira número
// inventado.
//
// O QUE ESTA MIGRAÇÃO FAZ
// Negócio SEM funil cuja etapa existe no funil "B2B Consultivo" recebe esse
// funil. É o único destino defensável: é o funil principal, o mais antigo, e a
// etapa do negócio pertence a ele. Negócio cuja etapa não existe lá (etapa do
// Social Selling, do B2C ou do pós-venda) fica SEM funil e vai para o log — quem
// decide o destino é o dono, não a migração.
//
// Idempotente: rodar de novo não muda nada.
migrate(
  (app) => {
    const log = app.logger()

    // 1. Localiza o funil principal pelo NOME, não pelo tipo.
    let funilPrincipal = null
    try {
      funilPrincipal = app.findFirstRecordByData('v1_crm_funis', 'nome', 'B2B Consultivo')
    } catch (_) {
      log.warn('0105: funil "B2B Consultivo" não encontrado — nada a fazer')
      return
    }

    let etapas = []
    try {
      const cru = funilPrincipal.getString('etapas_json')
      etapas = cru ? JSON.parse(cru) : []
    } catch (_) {
      etapas = []
    }
    if (!Array.isArray(etapas)) etapas = []
    const idsValidos = etapas
      .map(function (x) {
        return String((x && x.id) || '')
      })
      .filter(Boolean)
    if (idsValidos.length === 0) {
      log.warn('0105: funil principal sem etapas configuradas — nada a fazer')
      return
    }

    // 2. Percorre os negócios sem funil e classifica cada um.
    let vinculados = 0
    let semEtapa = 0
    let foraDoFunil = 0
    let jaComFunil = 0

    let deals = []
    try {
      deals = app.findRecordsByFilter('v1_deals', '', '', 0, 0)
    } catch (err) {
      log.error('0105: não foi possível ler os negócios', 'err', String(err))
      return
    }

    for (let i = 0; i < deals.length; i++) {
      const d = deals[i]
      if (d.getString('funil_id')) {
        jaComFunil++
        continue
      }

      const etapa = d.getString('etapa_id')
      if (!etapa) {
        semEtapa++
        continue
      }

      if (idsValidos.indexOf(etapa) === -1) {
        foraDoFunil++
        log.info('0105: negócio sem funil com etapa de outro funil', 'dealId', d.id, 'etapa', etapa)
        continue
      }

      d.set('funil_id', funilPrincipal.id)
      try {
        app.save(d)
        vinculados++
      } catch (err) {
        log.error('0105: falha ao vincular negócio ao funil', 'dealId', d.id, 'err', String(err))
      }
    }

    log.info(
      '0105: concluído',
      'vinculados',
      vinculados,
      'semEtapa',
      semEtapa,
      'etapaDeOutroFunil',
      foraDoFunil,
      'jaTinhamFunil',
      jaComFunil,
    )

    // 3. Negócios sem etapa há mais de 30 dias: são lixo de teste (valor zero,
    //    sem fechamento). Ficam como estão — quem apaga é o dono. Só registra.
    if (semEtapa > 0) {
      log.info('0105: negócios sem etapa mantidos como estão', 'qtd', semEtapa)
    }
  },
  (app) => {
    // Sem reversão: descobrir depois qual negócio tinha funil antes exigiria
    // guardar estado, e o vínculo ao funil correto não é dano.
  },
)
