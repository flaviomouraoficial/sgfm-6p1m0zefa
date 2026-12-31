/// <reference path="../pb_data/types.d.ts" />
// 1762200010 — Prontidão da Equipe: coleção v1_prontidao_respostas.
// Público anônimo CRIA (formulário /prontidao, sem login); list/view/update/delete
// somente admin. Idempotente: se a coleção já existe, não recria.
migrate(
  (app) => {
    try {
      app.findCollectionByNameOrId('v1_prontidao_respostas')
      return // já aplicada
    } catch (_) {
      // não existe: cria abaixo
    }

    const col = new Collection({
      type: 'base',
      name: 'v1_prontidao_respostas',
      listRule: '@request.auth.role = "admin"',
      viewRule: '@request.auth.role = "admin"',
      createRule: '', // público — formulário sem login
      updateRule: '@request.auth.role = "admin"',
      deleteRule: '@request.auth.role = "admin"',
      fields: [
        { name: 'nome', type: 'text', required: true, max: 200 },
        { name: 'email', type: 'text', required: true, max: 200 },
        { name: 'whatsapp', type: 'text', max: 40 },
        { name: 'empresa', type: 'text', max: 200 },
        // Notas 1-5 por afirmação, objeto {"dimensao:slug": nota}
        { name: 'respostas', type: 'json' },
        // Perguntas abertas {gargalos, forcas, plano90}
        { name: 'respostasAbertas', type: 'json' },
        // Nota por dimensão, objeto {"dimensao": 0-100}
        { name: 'pontuacaoDimensoes', type: 'json' },
        { name: 'pontuacaoFinal', type: 'number', required: true },
        { name: 'classificacao', type: 'text', required: true, max: 120 },
        { name: 'data', type: 'text', max: 40 },
        { name: 'created', type: 'autodate', onCreate: true },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_prontidao_email ON v1_prontidao_respostas (email)',
        'CREATE INDEX idx_prontidao_pontuacao ON v1_prontidao_respostas (pontuacaoFinal)',
      ],
    })
    app.save(col)
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('v1_prontidao_respostas')
      app.delete(col)
    } catch (e) {}
  },
)
