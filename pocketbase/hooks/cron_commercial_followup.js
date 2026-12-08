// Lembrete diário de follow-up comercial — roda às 07:00.
//
// ATUALIZAÇÃO 08/12/2026: antes este hook olhava SÓ v1_reunioes_comerciais,
// tabela que tem 1 registro desde sempre. Resultado: rodava todo dia e não
// encontrava nada para cobrar. Agora olha também v1_deals, onde está o funil
// inteiro (campos proximo_passo e data_proximo_passo, migração 0103).
//
// O negócio entra na cobrança quando:
//   - data_proximo_passo <= hoje
//   - não está ganho nem perdido
//   - não está encerrado por motivo de perda
cronAdd('commercial_followup_reminder', '0 7 * * *', () => {
  const hoje = new Date().toISOString().split('T')[0] // 'YYYY-MM-DD'
  const logger = $app.logger()

  // ---------- 1. Negócios do funil com próximo passo vencido ----------
  let deals = []
  try {
    deals = $app.findRecordsByFilter(
      'v1_deals',
      "data_proximo_passo != '' && data_proximo_passo <= {:hoje}" +
        " && stage != 'won' && stage != 'lost'",
      'data_proximo_passo',
      200,
      0,
      { hoje: hoje + ' 23:59:59.999Z' },
    )
  } catch (err) {
    logger.error('followup: erro ao consultar v1_deals', 'err', err.message)
  }

  // ---------- 2. Reuniões comerciais (comportamento original preservado) ----------
  let reunioes = []
  try {
    reunioes = $app.findRecordsByFilter(
      'v1_reunioes_comerciais',
      "data_proximo_contato != '' && data_proximo_contato <= {:hoje}" +
        " && resultado != 'Fechou' && resultado != 'Não qualificado'",
      'data_proximo_contato',
      200,
      0,
      { hoje: hoje },
    )
  } catch (err) {
    logger.error('followup: erro ao consultar v1_reunioes_comerciais', 'err', err.message)
  }

  if (deals.length === 0 && reunioes.length === 0) {
    logger.info('followup: nenhum follow-up pendente hoje')
    return
  }

  // ---------- 3. Quem recebe a notificação ----------
  let destinatarios = []
  try {
    destinatarios = $app.findRecordsByFilter(
      'users',
      "role = 'admin' || permissions ~ 'crm'",
      '',
      50,
      0,
    )
  } catch (_) {}
  if (destinatarios.length === 0) {
    try {
      destinatarios = $app.findRecordsByFilter('users', "role = 'admin'", '', 10, 0)
    } catch (_) {}
  }
  if (destinatarios.length === 0) {
    logger.info('followup: nenhum destinatário configurado')
    return
  }

  const notifCol = $app.findCollectionByNameOrId('v1_notifications')

  function avisar(titulo, mensagem) {
    destinatarios.forEach((u) => {
      try {
        const jaTem = $app.findRecordsByFilter(
          'v1_notifications',
          'user_id = {:user} && title = {:title} && is_read = false',
          '',
          1,
          0,
          { user: u.id, title: titulo },
        )
        if (jaTem.length > 0) return

        const n = new Record(notifCol)
        n.set('user_id', u.id)
        n.set('title', titulo)
        n.set('message', mensagem)
        n.set('is_read', false)
        $app.save(n)
      } catch (err) {
        logger.error('followup: falha ao criar notificação', 'err', err.message)
      }
    })
  }

  // ---------- 4. Negócios ----------
  deals.forEach((d) => {
    const nome = d.getString('clientName') || d.getString('title') || 'Negócio'
    const passo = d.getString('proximo_passo') || 'Definir o próximo passo'
    const quando = (d.getString('data_proximo_passo') || '').substring(0, 10)
    const atrasado = quando < hoje

    avisar(
      (atrasado ? '🚨 Follow-up atrasado: ' : '📅 Follow-up de hoje: ') + nome,
      'Negócio "' +
        (d.getString('title') || nome) +
        '". Próximo passo: ' +
        passo +
        '. Agendado para ' +
        quando +
        '.',
    )
  })

  // ---------- 5. Reuniões ----------
  reunioes.forEach((r) => {
    const lead = r.getString('lead_nome') || 'Lead'
    const empresa = r.getString('empresa') || ''
    const passo = r.getString('proximo_passo') || 'Fazer contato'
    const quando = r.getString('data_proximo_contato')
    const atrasado = quando < hoje

    avisar(
      (atrasado ? '🚨 Follow-up atrasado: ' : '📅 Follow-up de hoje: ') + lead,
      'Follow-up com ' +
        lead +
        (empresa ? ' (' + empresa + ')' : '') +
        ' agendado para ' +
        quando +
        '. Próximo passo: ' +
        passo +
        '.',
    )
  })

  logger.info('followup: concluído', 'deals', deals.length, 'reunioes', reunioes.length)
})
