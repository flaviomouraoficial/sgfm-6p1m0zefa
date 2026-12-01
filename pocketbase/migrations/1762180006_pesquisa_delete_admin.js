/// <reference path="../pb_data/types.d.ts" />
// 1762180006 — Pesquisa de satisfação: regra de DELETE da v1_pesquisa_respostas
// restrita a admin. Antes a regra era "@request.auth.id != ''" (qualquer usuário
// logado). Idempotente: reaplica a regra sem quebrar create público (""), nem
// list/view ("@request.auth.id != ''") nem update de admin já existentes.
migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('v1_pesquisa_respostas')
    col.deleteRule = "@request.auth.role = 'admin'"
    app.save(col)
  },
  (app) => {
    const col = app.findCollectionByNameOrId('v1_pesquisa_respostas')
    col.deleteRule = "@request.auth.id != ''"
    app.save(col)
  },
)
