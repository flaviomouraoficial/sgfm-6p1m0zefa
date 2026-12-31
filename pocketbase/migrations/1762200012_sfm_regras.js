/// <reference path="../pb_data/types.d.ts" />
// 1762200012 — SFM: corrige as regras das coleções v1_sfm_*.
// Na 1762200011 as coleções foram criadas com role "partner", que não existe
// nesta base; os parceiros do programa entram como users role "client".
// Esta migração atualiza as regras (idempotente: grava sempre o mesmo valor).
function regrasSfm(app, nome, regras) {
  const col = app.findCollectionByNameOrId(nome)
  col.listRule = regras.list
  col.viewRule = regras.view
  col.createRule = regras.create
  col.updateRule = regras.update
  col.deleteRule = regras.delete
  app.save(col)
}

migrate(
  (app) => {
    const admin = '@request.auth.role = "admin"'
    const dono = '@request.auth.role = "client" && user_id = @request.auth.id'
    const leituraOferta = admin + ' || @request.auth.role = "client"'
    const criaSolicitacao =
      '@request.auth.role = "client" && @request.body.user_id = @request.auth.id'

    regrasSfm(app, 'v1_sfm_ofertas', {
      list: leituraOferta,
      view: leituraOferta,
      create: admin,
      update: admin,
      delete: admin,
    })
    regrasSfm(app, 'v1_sfm_links', {
      list: admin + ' || (' + dono + ')',
      view: admin + ' || (' + dono + ')',
      create: admin,
      update: admin,
      delete: admin,
    })
    regrasSfm(app, 'v1_sfm_solicitacoes', {
      list: admin + ' || (' + dono + ')',
      view: admin + ' || (' + dono + ')',
      create: criaSolicitacao,
      update: admin,
      delete: admin,
    })
    regrasSfm(app, 'v1_sfm_extrato', {
      list: admin + ' || (' + dono + ')',
      view: admin + ' || (' + dono + ')',
      create: admin,
      update: admin,
      delete: admin,
    })
  },
  () => {},
)
