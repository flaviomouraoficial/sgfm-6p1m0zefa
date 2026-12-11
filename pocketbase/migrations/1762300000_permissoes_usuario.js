// 1762300000 — Permissões granulares por usuário.
//
// Pedido do Flávio: definir por usuário o que ele pode incluir, alterar,
// consultar e excluir em cada funcionalidade do sistema, e em quais funis do
// CRM ele pode entrar (ex.: alguém contratado só vê o funil Social Selling).
//
// ESTRUTURA
//   - permissoes: JSON — matriz funcionalidade × operação
//     ({ "crm": { "consultar": true, "criar": false, ... }, ... })
//   - funis_autorizados: JSON — array de ids de v1_crm_funis
//
// COEXISTÊNCIA: quem NÃO tem registro nesta coleção se comporta exatamente
// como hoje (a matriz só vale quando existe). role='admin' continua com
// acesso total a tudo, mesmo com registro.
//
// Idempotente: se a coleção já existe, nada é alterado.
migrate(
  (app) => {
    try {
      app.findCollectionByNameOrId('v1_user_permissions')
      return // já aplicada — não recriar
    } catch (_) {}

    let usersId = '_pb_users_auth_'
    try {
      usersId = '_pb_users_auth_'
    } catch (_) {}

    const collection = new Collection({
      name: 'v1_user_permissions',
      type: 'base',
      fields: [
        {
          name: 'user_id',
          type: 'relation',
          required: true,
          collectionId: usersId,
          maxSelect: 1,
          unique: true,
          cascadeDelete: true,
        },
        { name: 'permissoes', type: 'json' },
        { name: 'funis_autorizados', type: 'json' },
        { name: 'atualizado_por', type: 'text' },
      ],
      listRule: "@request.auth.id = user_id || @request.auth.role = 'admin'",
      viewRule: "@request.auth.id = user_id || @request.auth.role = 'admin'",
      showRule: "@request.auth.id = user_id || @request.auth.role = 'admin'",
      createRule: "@request.auth.role = 'admin'",
      updateRule: "@request.auth.role = 'admin'",
      deleteRule: "@request.auth.role = 'admin'",
    })
    app.save(collection)
  },
  (app) => {
    // Rollback: remove a coleção de permissões.
    try {
      const c = app.findCollectionByNameOrId('v1_user_permissions')
      app.delete(c)
    } catch (_) {}
  },
)
