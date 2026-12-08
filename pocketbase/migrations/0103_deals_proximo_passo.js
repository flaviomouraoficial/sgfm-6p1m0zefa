/// <reference path="../pb_data/types.d.ts" />
// 0103 — Próximo passo no negócio (v1_deals).
//
// Hoje o "próximo passo" só existe em v1_reunioes_comerciais, tabela que tem
// 1 registro desde sempre — por isso o hook cron_commercial_followup.js roda
// às 7h e não encontra nada para cobrar. Com o campo no próprio negócio, o
// follow-up passa a acompanhar o funil inteiro, inclusive a prospecção.
//
// Ambos os campos são OPCIONAIS: negócio sem próximo passo definido é estado
// válido e correto, não falha.
migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('v1_deals')

    if (!col.fields.getByName('proximo_passo')) {
      col.fields.add(
        new TextField({
          name: 'proximo_passo',
          required: false,
          max: 500,
          presentable: true,
        }),
      )
    }

    if (!col.fields.getByName('data_proximo_passo')) {
      col.fields.add(
        new DateField({
          name: 'data_proximo_passo',
          required: false,
        }),
      )
    }

    app.save(col)
  },
  (app) => {
    const col = app.findCollectionByNameOrId('v1_deals')
    const passo = col.fields.getByName('proximo_passo')
    if (passo) col.fields.removeById(passo.id)
    const data = col.fields.getByName('data_proximo_passo')
    if (data) col.fields.removeById(data.id)
    app.save(col)
  },
)
