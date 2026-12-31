/// <reference path="../pb_data/types.d.ts" />
// 1762200011 — SFM Programa Parceiro Consultivo: coleções v1_sfm_*.
// Regras: admin faz tudo; parceiro é um users (role partner) que lê ofertas,
// lê os próprios links, cria e lê as próprias solicitações e lê o próprio extrato.
// Idempotente: cada coleção só é criada se não existir.
function criarColecaoSfm(app, def) {
  try {
    app.findCollectionByNameOrId(def.name)
    return // já existe: idempotente
  } catch (_) {
    const col = new Collection(def)
    app.save(col)
  }
}

migrate(
  (app) => {
    const admin = '@request.auth.role = "admin"'
    const dono = '@request.auth.role = "client" && user_id = @request.auth.id'
    const leituraOferta = admin + ' || @request.auth.role = "client"'
    const criaSolicitacao =
      '@request.auth.role = "client" && @request.body.user_id = @request.auth.id'

    criarColecaoSfm(app, {
      type: 'base',
      name: 'v1_sfm_regras',
      listRule: admin,
      viewRule: admin,
      createRule: admin,
      updateRule: admin,
      deleteRule: admin,
      fields: [
        { name: 'ativa', type: 'bool' },
        { name: 'dados', type: 'json' },
        { name: 'created', type: 'autodate', onCreate: true },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
    })

    criarColecaoSfm(app, {
      type: 'base',
      name: 'v1_sfm_ofertas',
      listRule: leituraOferta,
      viewRule: leituraOferta,
      createRule: admin,
      updateRule: admin,
      deleteRule: admin,
      fields: [
        { name: 'dados', type: 'json' },
        { name: 'created', type: 'autodate', onCreate: true },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
    })

    criarColecaoSfm(app, {
      type: 'base',
      name: 'v1_sfm_parceiros',
      listRule: admin,
      viewRule: admin,
      createRule: admin,
      updateRule: admin,
      deleteRule: admin,
      fields: [
        { name: 'user_id', type: 'relation', collectionId: '_pb_users_auth_', maxSelect: 1 },
        { name: 'dados', type: 'json' },
        { name: 'created', type: 'autodate', onCreate: true },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
    })

    criarColecaoSfm(app, {
      type: 'base',
      name: 'v1_sfm_links',
      listRule: admin + ' || (' + dono + ')',
      viewRule: admin + ' || (' + dono + ')',
      createRule: admin,
      updateRule: admin,
      deleteRule: admin,
      fields: [
        { name: 'user_id', type: 'relation', collectionId: '_pb_users_auth_', maxSelect: 1 },
        { name: 'dados', type: 'json' },
        { name: 'created', type: 'autodate', onCreate: true },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
    })

    criarColecaoSfm(app, {
      type: 'base',
      name: 'v1_sfm_solicitacoes',
      listRule: admin + ' || (' + dono + ')',
      viewRule: admin + ' || (' + dono + ')',
      createRule: criaSolicitacao,
      updateRule: admin,
      deleteRule: admin,
      fields: [
        { name: 'user_id', type: 'relation', collectionId: '_pb_users_auth_', maxSelect: 1 },
        { name: 'dados', type: 'json' },
        { name: 'created', type: 'autodate', onCreate: true },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
    })

    criarColecaoSfm(app, {
      type: 'base',
      name: 'v1_sfm_vendas',
      listRule: admin,
      viewRule: admin,
      createRule: admin,
      updateRule: admin,
      deleteRule: admin,
      fields: [
        { name: 'dados', type: 'json' },
        { name: 'created', type: 'autodate', onCreate: true },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
    })

    criarColecaoSfm(app, {
      type: 'base',
      name: 'v1_sfm_comissoes',
      listRule: admin,
      viewRule: admin,
      createRule: admin,
      updateRule: admin,
      deleteRule: admin,
      fields: [
        { name: 'dados', type: 'json' },
        { name: 'created', type: 'autodate', onCreate: true },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
    })

    criarColecaoSfm(app, {
      type: 'base',
      name: 'v1_sfm_lotes',
      listRule: admin,
      viewRule: admin,
      createRule: admin,
      updateRule: admin,
      deleteRule: admin,
      fields: [
        { name: 'dados', type: 'json' },
        { name: 'created', type: 'autodate', onCreate: true },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
    })

    criarColecaoSfm(app, {
      type: 'base',
      name: 'v1_sfm_extrato',
      listRule: admin + ' || (' + dono + ')',
      viewRule: admin + ' || (' + dono + ')',
      createRule: admin,
      updateRule: admin,
      deleteRule: admin,
      fields: [
        { name: 'user_id', type: 'relation', collectionId: '_pb_users_auth_', maxSelect: 1 },
        { name: 'dados', type: 'json' },
        { name: 'created', type: 'autodate', onCreate: true },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
    })
  },
  (app) => {
    const nomes = [
      'v1_sfm_regras',
      'v1_sfm_ofertas',
      'v1_sfm_parceiros',
      'v1_sfm_links',
      'v1_sfm_solicitacoes',
      'v1_sfm_vendas',
      'v1_sfm_comissoes',
      'v1_sfm_lotes',
      'v1_sfm_extrato',
    ]
    nomes.forEach((n) => {
      try {
        const c = app.findCollectionByNameOrId(n)
        app.delete(c)
      } catch (e) {}
    })
  },
)
