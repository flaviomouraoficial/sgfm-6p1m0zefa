// 1762200001 — Funil B2B: "Proposta Customizada" vira "Proposta Enviada" e entra
// a etapa "Elaboração de Proposta".
//
// Pedido do Flávio: no funil B2B Consultivo, depois de "Reunião de Diagnóstico"
// entra o trabalho interno "Elaboração de Proposta"; quando a proposta sai,
// ela vai para "Proposta Enviada" (antiga "Proposta Customizada").
//
// O QUE FAZ
//   1. Renomeia a etapa 'proposta' para "Proposta Enviada" MANTENDO o id —
//      os deals já posicionados nela continuam apontando para a mesma etapa,
//      nenhum negócio muda de coluna.
//   2. Insere a etapa nova 'elaboracao_proposta' logo após 'reuniao',
//      começando vazia (nenhum deal é movido para ela).
//
// Idempotente: roda de novo não duplica etapa nem muda nada.
migrate(
  (app) => {
    const log = app.logger()

    let funil = null
    try {
      funil = app.findFirstRecordByFilter('v1_crm_funis', 'nome = {:n}', { n: 'B2B Consultivo' })
    } catch (_) {
      funil = null
    }
    if (!funil) {
      log.warn('1762200001: funil "B2B Consultivo" não encontrado — nada a fazer')
      return
    }

    let etapas = []
    try {
      const cru = funil.getString('etapas_json')
      etapas = cru ? JSON.parse(cru) : []
    } catch (err) {
      log.error('1762200001: etapas_json ilegível', 'err', String(err))
      return
    }
    if (!Array.isArray(etapas)) etapas = []

    let mudou = false

    // 1. Renomeia 'proposta' → "Proposta Enviada" (mesmo id, deals preservados)
    for (let i = 0; i < etapas.length; i++) {
      const et = etapas[i]
      if (et && et.id === 'proposta' && et.label !== 'Proposta Enviada') {
        et.label = 'Proposta Enviada'
        mudou = true
      }
    }

    // 2. Insere 'elaboracao_proposta' logo após 'reuniao', se ainda não existe
    const idxReuniao = etapas.findIndex((et) => et && et.id === 'reuniao')
    const idxNova = etapas.findIndex((et) => et && et.id === 'elaboracao_proposta')
    if (idxNova === -1) {
      const nova = {
        id: 'elaboracao_proposta',
        label: 'Elaboração de Proposta',
        color: '#f97316',
      }
      if (idxReuniao === -1) etapas.push(nova)
      else etapas.splice(idxReuniao + 1, 0, nova)
      mudou = true
    }

    if (!mudou) {
      log.info('1762200001: funil B2B já está na forma nova — nada a fazer')
      return
    }

    funil.set('etapas_json', JSON.stringify(etapas))
    app.save(funil)
    log.info('1762200001: funil B2B atualizado (6 etapas)')
  },
  (app) => {
    // Sem reversão de dados: remover a etapa nova no rollback deixaria deals
    // órfãos. A forma antiga se restaura editando o funil em Configurações.
  },
)
