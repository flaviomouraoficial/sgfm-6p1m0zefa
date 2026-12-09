// REGRA ÚNICA DE ETAPA DO NEGÓCIO — normalização no servidor (Onda 1).
//
// A tela já normaliza (src/lib/crm-etapas.ts), mas qualquer escrita que não passe
// pela tela — importação, chamada direta à API, assistente comercial — poderia
// gravar `stage` e `etapa_id` discordando de novo. Este hook garante a regra no
// ponto por onde toda escrita passa: o modelo.
//
// Regra (09/12/2026):
//   1. `etapa_id` é a verdade.
//   2. `stage` é sempre derivado de `etapa_id`.
//   3. Negócio sem `etapa_id` (legado) tem a etapa deduzida do `stage`.
//   4. Negócio sem funil só assume o B2B quando tem cara de B2B; negócio de
//      outro funil fica sem funil até alguém escolher — melhor sem do que errado.
//
// IMPORTANTE: o runtime dos hooks executa cada callback numa VM separada, sem
// acesso a funções declaradas no topo do arquivo. Por isso a lógica se repete
// dentro de cada callback — de propósito. Não mover para uma função externa.

onRecordCreate((e) => {
  try {
    const rec = e.record

    const STAGE_PARA_ETAPA = {
      lead: 'prospeccao',
      contact: 'reuniao',
      proposal: 'proposta',
      negotiation: 'negociacao',
      won: 'won',
      lost: 'lost',
    }
    const ETAPA_PARA_STAGE_B2B = {
      prospeccao: 'lead',
      reuniao: 'contact',
      proposta: 'proposal',
      negociacao: 'negotiation',
      fechamento: 'negotiation',
      won: 'won',
      lost: 'lost',
    }
    const RESULTADO = ['won', 'lost']

    let funilId = rec.getString('funil_id')
    const etapaOriginal = rec.getString('etapa_id')
    const stage = rec.getString('stage')

    // 4. Sem funil: só assume B2B quando o negócio é de B2B.
    if (!funilId) {
      const etapaParaDecidir = etapaOriginal || STAGE_PARA_ETAPA[stage] || stage
      const ehB2b = !etapaParaDecidir || !!ETAPA_PARA_STAGE_B2B[etapaParaDecidir]
      if (ehB2b) {
        try {
          const b2b = $app.findRecordsByFilter('v1_crm_funis', 'tipo = "b2b"', '', 1, 0)
          if (b2b.length) {
            rec.set('funil_id', b2b[0].id)
            funilId = b2b[0].id
          }
        } catch (_) {}
      }
    }

    // Etapas que o funil realmente exibe (configuradas + Ganho/Perdido).
    let tipo = null
    let visiveis = []
    if (funilId) {
      try {
        const funil = $app.findRecordById('v1_crm_funis', funilId)
        tipo = funil.getString('tipo') || 'b2b'
        let etapas = []
        try {
          const cru = funil.getString('etapas_json')
          etapas = cru ? JSON.parse(cru) : []
        } catch (_) {
          etapas = []
        }
        if (!Array.isArray(etapas)) etapas = []
        visiveis = etapas
          .map(function (et) {
            return String((et && et.id) || '')
          })
          .filter(Boolean)
          .concat(RESULTADO)
      } catch (_) {}
    }

    // 3. Sem etapa → deduz do stage legado.
    let etapaId = etapaOriginal
    if (!etapaId && stage) {
      etapaId = STAGE_PARA_ETAPA[stage] || stage
      rec.set('etapa_id', etapaId)
    }

    if (etapaId) {
      if (visiveis.length > 0 && visiveis.indexOf(etapaId) === -1) {
        $app
          .logger()
          .warn(
            'deals: etapa fora do funil',
            'dealId',
            rec.id,
            'funilId',
            funilId,
            'etapaId',
            etapaId,
          )
      }

      // 2. `stage` sempre derivado da etapa.
      let derivado
      if (RESULTADO.indexOf(etapaId) !== -1) derivado = etapaId
      else if (tipo === 'b2b' || tipo === null) derivado = ETAPA_PARA_STAGE_B2B[etapaId] || etapaId
      else derivado = etapaId

      if (rec.getString('stage') !== derivado) rec.set('stage', derivado)
    }
  } catch (err) {
    $app
      .logger()
      .error(
        'deals: falha ao normalizar etapa (create)',
        'err',
        err && err.message ? err.message : String(err),
      )
  }
  e.next()
}, 'v1_deals')

onRecordUpdate((e) => {
  try {
    const rec = e.record

    const STAGE_PARA_ETAPA = {
      lead: 'prospeccao',
      contact: 'reuniao',
      proposal: 'proposta',
      negotiation: 'negociacao',
      won: 'won',
      lost: 'lost',
    }
    const ETAPA_PARA_STAGE_B2B = {
      prospeccao: 'lead',
      reuniao: 'contact',
      proposta: 'proposal',
      negociacao: 'negotiation',
      fechamento: 'negotiation',
      won: 'won',
      lost: 'lost',
    }
    const RESULTADO = ['won', 'lost']

    let funilId = rec.getString('funil_id')
    const etapaOriginal = rec.getString('etapa_id')
    const stage = rec.getString('stage')

    if (!funilId) {
      const etapaParaDecidir = etapaOriginal || STAGE_PARA_ETAPA[stage] || stage
      const ehB2b = !etapaParaDecidir || !!ETAPA_PARA_STAGE_B2B[etapaParaDecidir]
      if (ehB2b) {
        try {
          const b2b = $app.findRecordsByFilter('v1_crm_funis', 'tipo = "b2b"', '', 1, 0)
          if (b2b.length) {
            rec.set('funil_id', b2b[0].id)
            funilId = b2b[0].id
          }
        } catch (_) {}
      }
    }

    let tipo = null
    let visiveis = []
    if (funilId) {
      try {
        const funil = $app.findRecordById('v1_crm_funis', funilId)
        tipo = funil.getString('tipo') || 'b2b'
        let etapas = []
        try {
          const cru = funil.getString('etapas_json')
          etapas = cru ? JSON.parse(cru) : []
        } catch (_) {
          etapas = []
        }
        if (!Array.isArray(etapas)) etapas = []
        visiveis = etapas
          .map(function (et) {
            return String((et && et.id) || '')
          })
          .filter(Boolean)
          .concat(RESULTADO)
      } catch (_) {}
    }

    let etapaId = etapaOriginal
    if (!etapaId && stage) {
      etapaId = STAGE_PARA_ETAPA[stage] || stage
      rec.set('etapa_id', etapaId)
    }

    if (etapaId) {
      if (visiveis.length > 0 && visiveis.indexOf(etapaId) === -1) {
        $app
          .logger()
          .warn(
            'deals: etapa fora do funil',
            'dealId',
            rec.id,
            'funilId',
            funilId,
            'etapaId',
            etapaId,
          )
      }

      let derivado
      if (RESULTADO.indexOf(etapaId) !== -1) derivado = etapaId
      else if (tipo === 'b2b' || tipo === null) derivado = ETAPA_PARA_STAGE_B2B[etapaId] || etapaId
      else derivado = etapaId

      if (rec.getString('stage') !== derivado) rec.set('stage', derivado)
    }
  } catch (err) {
    $app
      .logger()
      .error(
        'deals: falha ao normalizar etapa (update)',
        'err',
        err && err.message ? err.message : String(err),
      )
  }
  e.next()
}, 'v1_deals')
