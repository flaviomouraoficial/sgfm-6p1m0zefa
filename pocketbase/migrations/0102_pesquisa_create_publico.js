/// <reference path="../pb_data/types.d.ts" />
// 0102 — Pesquisa de satisfação: liberar criação pública de respostas.
// No PocketBase, regra `null` = somente superusuário; "" (vazia) = anônimo.
// 0101 gravou createRule como null com intenção pública — corrigindo para "".
migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('v1_pesquisa_respostas')
    col.createRule = ''
    app.save(col)
  },
  (app) => {
    const col = app.findCollectionByNameOrId('v1_pesquisa_respostas')
    col.createRule = null
    app.save(col)
  },
)
