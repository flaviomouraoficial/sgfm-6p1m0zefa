// REGRA ÚNICA DE ETAPA DO NEGÓCIO — normalização no servidor (Onda 1).
//
// A tela já normaliza (src/lib/crm-etapas.ts), mas qualquer escrita que não passe
// pela tela — hook, importação, chamada direta à API, assistente comercial —
// poderia gravar `stage` e `etapa_id` discordando de novo. Este hook garante a
// regra no ponto por onde toda escrita passa: o modelo.
//
// Regra (09/12/2026):
//   1. `etapa_id` é a verdade.
//   2. `stage` é sempre derivado de `etapa_id`.
//   3. Negócio sem `etapa_id` (legado) tem a etapa deduzida do `stage`.
//   4. Negócio sem funil só recebe o funil B2B quando o `stage` dele é de B2B;
//      senão fica sem funil (não se inventa funil para negócio de B2C).
//
// Idempotente: rodar de novo sobre o mesmo registro não muda nada.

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

// Etapas que o funil realmente exibe: as configuradas + Ganho/Perdido.
function etapasDoFunil(funilId) {
  if (!funilId) return null
  let funil = null
  try {
    funil = $app.findRecordById('v1_crm_funis', funilId)
  } catch (_) {
    return null
  }
  let etapas = []
  try {
    const cru = funil.getString('etapas_json')
    etapas = cru ? JSON.parse(cru) : []
  } catch (_) {
    etapas = []
  }
  if (!Array.isArray(etapas)) etapas = []
  const ids = etapas
    .map(function (e) {
      return String((e && e.id) || '')
    })
    .filter(Boolean)
  return { tipo: funil.getString('tipo') || 'b2b', ids: ids.concat(RESULTADO) }
}

function funilPorTipo(tipo) {
  try {
    const fs = $app.findRecordsByFilter('v1_crm_funis', 'tipo = {:tipo}', '', 1, 0, { tipo: tipo })
    return fs.length ? fs[0].id : ''
  } catch (_) {
    return ''
  }
}

function normalizar(rec) {
  let funilId = rec.getString('funil_id')
  const etapaOriginal = rec.getString('etapa_id')
  const stage = rec.getString('stage')

  // 4. Sem funil: só assume B2B se o negócio tem cara de B2B (etapa do funil
  //    B2B ou stage legado de B2B). Negócio de outro tipo fica sem funil até
  //    alguém escolher — melhor sem funil do que no funil errado.
  if (!funilId) {
    const etapaParaDecidir = etapaOriginal || StageParaEtapa(stage)
    const ehB2b = !!ETAPA_PARA_STAGE_B2B[etapaParaDecidir] || etapaParaDecidir === ''
    if (ehB2b) {
      const b2b = funilPorTipo('b2b')
      if (b2b) {
        rec.set('funil_id', b2b)
        funilId = b2b
      }
    }
  }

  const info = etapasDoFunil(funilId)
  const tipo = info ? info.tipo : null
  const visiveis = info ? info.ids : []

  // 3. Sem etapa → deduz do stage legado.
  let etapaId = etapaOriginal
  if (!etapaId && stage) {
    etapaId = StageParaEtapa(stage)
    rec.set('etapa_id', etapaId)
  }

  if (!etapaId) return

  // Etapa fora do funil do negócio: não reescreve (pode ser etapa de outro
  // funil). Registra para não trocar dado de lugar sem o dono saber.
  if (visiveis.length > 0 && visiveis.indexOf(etapaId) === -1) {
    $app
      .logger()
      .warn('deals: etapa fora do funil', 'dealId', rec.id, 'funilId', funilId, 'etapaId', etapaId)
  }

  // 2. `stage` sempre derivado da etapa.
  let derivado
  if (RESULTADO.indexOf(etapaId) !== -1) derivado = etapaId
  else if (tipo === 'b2b' || tipo === null) derivado = ETAPA_PARA_STAGE_B2B[etapaId] || etapaId
  else derivado = etapaId

  if (rec.getString('stage') !== derivado) rec.set('stage', derivado)
}

function StageParaEtapa(stage) {
  if (!stage) return ''
  return STAGE_PARA_ETAPA[stage] || stage
}

onRecordCreate((e) => {
  try {
    normalizar(e.record)
  } catch (err) {
    $app
      .logger()
      .error(
        'deals: falha ao normalizar etapa',
        'err',
        err && err.message ? err.message : String(err),
      )
  }
  e.next()
}, 'v1_deals')

onRecordUpdate((e) => {
  try {
    normalizar(e.record)
  } catch (err) {
    $app
      .logger()
      .error(
        'deals: falha ao normalizar etapa',
        'err',
        err && err.message ? err.message : String(err),
      )
  }
  e.next()
}, 'v1_deals')
