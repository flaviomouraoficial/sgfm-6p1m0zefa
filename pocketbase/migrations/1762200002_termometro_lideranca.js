/// <reference path="../pb_data/types.d.ts" />
// 1762200002 — Termômetro da Liderança: coleção v1_termometro_respostas.
// Público anônimo CRIA (formulário /termometro, sem login); list/view/update/delete
// somente admin. Idempotente: se a coleção já existe, não recria.
migrate(
  (app) => {
    try {
      app.findCollectionByNameOrId('v1_termometro_respostas')
      return // já aplicada
    } catch (_) {
      // não existe: cria abaixo
    }

    const col = new Collection({
      type: 'base',
      name: 'v1_termometro_respostas',
      listRule: '@request.auth.role = "admin"',
      viewRule: '@request.auth.role = "admin"',
      createRule: '', // público — formulário sem login
      updateRule: '@request.auth.role = "admin"',
      deleteRule: '@request.auth.role = "admin"',
      fields: [
        { name: 'nome', type: 'text', required: true, max: 200 },
        { name: 'email', type: 'text', required: true, max: 200 },
        { name: 'whatsapp', type: 'text', max: 40 },
        { name: 'segmento', type: 'text', max: 200 },
        // Contexto da liderança (7 perguntas, objeto {pergunta: resposta})
        { name: 'contexto', type: 'json' },
        // Notas 1-5 por afirmação, objeto {"bloco-afirmacao": nota}
        { name: 'avaliacao', type: 'json' },
        // Bloco 6 (preparação), objeto {"0": nota, ...} — null quando não aplicável
        { name: 'bloco6', type: 'json' },
        // Perguntas abertas {desafio, decisao, noventa}
        { name: 'respostasAbertas', type: 'json' },
        // Pontuação média por bloco, array [{name, short, avg, pct}]
        { name: 'pontuacaoBlocos', type: 'json' },
        { name: 'pontuacaoFinal', type: 'number', required: true },
        { name: 'classificacao', type: 'text', required: true, max: 120 },
        { name: 'notaBloco6', type: 'number' },
        { name: 'data', type: 'text', max: 40 },
        { name: 'created', type: 'autodate', onCreate: true },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_termometro_email ON v1_termometro_respostas (email)',
        'CREATE INDEX idx_termometro_pontuacao ON v1_termometro_respostas (pontuacaoFinal)',
      ],
    })
    app.save(col)
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('v1_termometro_respostas')
      app.delete(col)
    } catch (e) {}
  },
)
