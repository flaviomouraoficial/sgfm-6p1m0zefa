// 0104 — CRM Onda 1: devolve os negócios perdidos e ganhos à coluna certa.
//
// O QUE ACONTECEU
// A migração 1762200000_crm_onda1.js, ao preencher `etapa_id` nos negócios que já
// existiam, usou este mapa:
//     lost  -> 'prospeccao'
//     won   -> 'fechamento'
// Ela deixou o `stage` intacto ('lost' / 'won'). Como a tela do funil passou a
// ler `etapa_id` primeiro, o resultado foi:
//   - todo negócio PERDIDO antigo apareceu na coluna "Prospecção", contado como
//     oportunidade aberta;
//   - todo negócio GANHO antigo apareceu em "Fechamento", também contado como
//     aberto.
//
// POR QUE ESTA MIGRAÇÃO É SEGURA
// O `stage` ficou intacto naquela altura e é o registro fiel do que aconteceu:
// ninguém grava 'lost'/'won' em `stage` sem ser para marcar resultado (a tela,
// ao marcar ganho/perda, grava os dois campos juntos e iguais). Portanto:
//     stage = 'won' e etapa_id <> 'won'   ->  era GANHO
//     stage = 'lost' e etapa_id <> 'lost' ->  era PERDIDO
// Um negócio movido à mão depois da migração não cai nestas condições, porque a
// tela grava a etapa escolhida também no `stage`: os dois ficam iguais.
//
// Roda em SQL, sem validação e sem hooks: é correção de dado, não mudança de
// comportamento. A regra daqui em diante está em
// pocketbase/hooks/deals_normaliza_etapa.js.
migrate(
  (app) => {
    const log = app.logger()

    // Retrato do que existe hoje, para conferência no log depois da execução.
    try {
      const linhas = app
        .db()
        .newQuery(
          'SELECT stage, etapa_id, COUNT(*) AS qtd FROM v1_deals ' +
            "WHERE stage IN ('won','lost') GROUP BY stage, etapa_id ORDER BY qtd DESC",
        )
        .all()
      for (let i = 0; i < linhas.length; i++) {
        log.info(
          '0104: antes',
          'stage',
          String(linhas[i].get('stage')),
          'etapa_id',
          String(linhas[i].get('etapa_id')),
          'qtd',
          Number(linhas[i].get('qtd')) || 0,
        )
      }
    } catch (err) {
      log.warn('0104: não foi possível tirar o retrato antes', 'err', String(err))
    }

    // Ganhos: a etapa volta a ser 'won'.
    app
      .db()
      .newQuery(
        "UPDATE v1_deals SET etapa_id = 'won', stage = 'won', " +
          "updated = strftime('%Y-%m-%d %H:%M:%fZ', 'now') " +
          "WHERE stage = 'won' AND (etapa_id IS NULL OR etapa_id <> 'won')",
      )
      .execute()

    // Perdidos: a etapa volta a ser 'lost'.
    app
      .db()
      .newQuery(
        "UPDATE v1_deals SET etapa_id = 'lost', stage = 'lost', " +
          "updated = strftime('%Y-%m-%d %H:%M:%fZ', 'now') " +
          "WHERE stage = 'lost' AND (etapa_id IS NULL OR etapa_id <> 'lost')",
      )
      .execute()

    // Conferência final: quantos negócios ficaram em cada resultado.
    try {
      const resumo = app
        .db()
        .newQuery(
          "SELECT stage, COUNT(*) AS qtd FROM v1_deals WHERE stage IN ('won','lost') GROUP BY stage",
        )
        .all()
      for (let i = 0; i < resumo.length; i++) {
        log.info(
          '0104: depois',
          'stage',
          String(resumo[i].get('stage')),
          'qtd',
          Number(resumo[i].get('qtd')) || 0,
        )
      }
    } catch (err) {
      log.warn('0104: resumo final falhou', 'err', String(err))
    }
  },
  (app) => {
    // Reversão: reproduz o estado que a migração antiga deixou.
    app
      .db()
      .newQuery(
        "UPDATE v1_deals SET etapa_id = 'fechamento' WHERE stage = 'won' AND etapa_id = 'won'",
      )
      .execute()
    app
      .db()
      .newQuery(
        "UPDATE v1_deals SET etapa_id = 'prospeccao' WHERE stage = 'lost' AND etapa_id = 'lost'",
      )
      .execute()
  },
)
