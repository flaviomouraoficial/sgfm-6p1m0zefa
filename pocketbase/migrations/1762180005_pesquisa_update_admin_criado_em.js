/// <reference path="../pb_data/types.d.ts" />
// 1762180005 — Pesquisa de satisfação: campo criado_em + regra de UPDATE para admin.
// A coleção v1_pesquisa_respostas foi criada sem autodate (sem created/updated):
// qualquer query com sort retorna 400. Este campo próprio dá data de gravação
// ao painel, sem depender de "created".
// Regra de update: usuário autenticado com role admin pode editar respostas;
// create público (""), list/view/delete seguem como estavam.
migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('v1_pesquisa_respostas')
    // idempotente: só adiciona o campo se ainda não existir
    if (!col.fields.getByName('criado_em')) {
      col.fields.add(new AutoDateField({ name: 'criado_em', onCreate: true, onUpdate: false }))
    }
    col.updateRule = "@request.auth.role = 'admin'"
    app.save(col)
  },
  (app) => {
    const col = app.findCollectionByNameOrId('v1_pesquisa_respostas')
    col.updateRule = null
    if (col.fields.getByName('criado_em')) {
      col.fields.removeByName('criado_em')
    }
    app.save(col)
  },
)
