// Termômetro da Liderança — coleção v1_termometro_respostas.
// Criação pública (página /termometro, sem login), leitura/edição/exclusão só admin.
// Idempotente: no-op em banco já migrado.
migrate(
  (app) => {
    const ADMIN_RULE =
      "@request.auth.role = 'admin' || @request.auth.email = 'flavio@trendconsultoria.com.br' || @request.auth.email = 'admin@grupoflaviomoura.com.br'"

    try {
      app.findCollectionByNameOrId('v1_termometro_respostas')
      app.logger().info('termometro: coleção já existe — no-op')
      return
    } catch (_) {
      // não existe: criar
    }

    app.save(
      new Collection({
        name: 'v1_termometro_respostas',
        type: 'base',
        listRule: ADMIN_RULE,
        viewRule: ADMIN_RULE,
        createRule: '', // público: página /termometro grava sem login
        updateRule: ADMIN_RULE,
        deleteRule: ADMIN_RULE,
        fields: [
          { name: 'nome', type: 'text', required: true, max: 160 },
          { name: 'email', type: 'email', required: true, max: 200 },
          { name: 'whatsapp', type: 'text', max: 30 },
          { name: 'segmento', type: 'text', max: 160 },
          { name: 'contexto', type: 'json' },
          { name: 'avaliacao', type: 'json' },
          { name: 'bloco6', type: 'json' },
          { name: 'respostasAbertas', type: 'json' },
          { name: 'pontuacaoBlocos', type: 'json' },
          { name: 'pontuacaoFinal', type: 'number' },
          { name: 'classificacao', type: 'text', max: 80 },
          { name: 'notaBloco6', type: 'number' },
          { name: 'data', type: 'text', max: 40 },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE INDEX idx_termometro_email ON v1_termometro_respostas (email)',
          'CREATE INDEX idx_termometro_data ON v1_termometro_respostas (data)',
        ],
      }),
    )

    app.logger().info('termometro: coleção v1_termometro_respostas criada')
  },
  (app) => {
    try {
      app.delete(app.findCollectionByNameOrId('v1_termometro_respostas'))
    } catch (_) {}
  },
)
