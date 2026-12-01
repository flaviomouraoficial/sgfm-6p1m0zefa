/// <reference path="../pb_data/types.d.ts" />
// 0101 — Pesquisa de satisfação do contratante: respostas, metas e textos editáveis
migrate(
  (app) => {
    const ITENS = [
      'aderencia_proposta',
      'cumprimento_prazos',
      'qualidade_tecnica',
      'conhecimento_instrutor',
      'conducao_facilitador',
      'carga_horaria',
      'material_apoio',
      'relacionamento_consultor',
      'comunicacao_previa',
      'rotinas_administrativas',
      'resolucao_problemas',
      'valor_investimento',
      'nota_geral',
    ]

    const num = () => ({ required: false, min: 0, max: 10, onlyInt: false })

    // ---------- v1_pesquisa_respostas ----------
    const respostas = new Collection({
      type: 'base',
      name: 'v1_pesquisa_respostas',
      listRule: '@request.auth.id != ""',
      viewRule: '@request.auth.id != ""',
      createRule: null, // público (formulário sem login)
      updateRule: null,
      deleteRule: '@request.auth.id != ""',
      fields: [
        { name: 'id_projeto', type: 'text', max: 200 },
        { name: 'chave_projeto', type: 'text', max: 200 },
        { name: 'empresa', type: 'text', required: true, max: 200 },
        { name: 'nome_respondente', type: 'text', required: true, max: 200 },
        { name: 'email', type: 'text', required: true, max: 200 },
        { name: 'cargo', type: 'text', required: true, max: 100 },
        { name: 'tipo_entrega', type: 'text', required: true, max: 100 },
        { name: 'tema_projeto', type: 'text', required: true, max: 300 },
        { name: 'mes_ano_entrega', type: 'text', required: true, max: 20 },
        { name: 'papel_contratacao', type: 'text', required: true, max: 100 },
        ...ITENS.map((n) => ({ name: n, type: 'number', ...num() })),
        { name: 'nota_recomendacao', type: 'number', ...num() },
        { name: 'motivo_nota', type: 'text', required: true, min: 15, max: 1500 },
        { name: 'fatores_decisao', type: 'json' },
        { name: 'fator_primeiro', type: 'text', max: 200 },
        { name: 'fator_segundo', type: 'text', max: 200 },
        { name: 'fator_terceiro', type: 'text', max: 200 },
        { name: 'fator_outro_texto', type: 'text', max: 500 },
        { name: 'origem_contato', type: 'text', max: 100 },
        { name: 'o_que_pesaria_hoje', type: 'text', max: 500 },
        { name: 'aberta_funcionou', type: 'text', max: 2000 },
        { name: 'aberta_corrigir', type: 'text', max: 2000 },
        { name: 'aberta_mudanca_observada', type: 'text', max: 2000 },
        { name: 'autorizacao_depoimento', type: 'text', max: 100 },
        { name: 'proximo_desafio', type: 'text', max: 2000 },
        { name: 'quer_contato', type: 'text', max: 100 },
        { name: 'contato_preferencia', type: 'text', max: 300 },
        { name: 'media_geral_respondente', type: 'number' },
        { name: 'indice_recomendacao_respondente', type: 'number' },
      ],
    })
    app.save(respostas)

    // ---------- índices (idempotentes) ----------
    const IDX = [
      `CREATE INDEX IF NOT EXISTS idx_pesquisa_chave ON v1_pesquisa_respostas (chave_projeto)`,
      `CREATE INDEX IF NOT EXISTS idx_pesquisa_empresa ON v1_pesquisa_respostas (empresa)`,
      `CREATE INDEX IF NOT EXISTS idx_pesquisa_nome_projeto ON v1_pesquisa_respostas (nome_respondente, chave_projeto)`,
    ]
    for (const sql of IDX) {
      try {
        app.db().newQuery(sql).execute()
      } catch (e) {
        // índice já existe
      }
    }

    // ---------- v1_pesquisa_metas ----------
    const metas = new Collection({
      type: 'base',
      name: 'v1_pesquisa_metas',
      listRule: '@request.auth.id != ""',
      viewRule: '@request.auth.id != ""',
      createRule: '@request.auth.id != ""',
      updateRule: '@request.auth.id != ""',
      deleteRule: '@request.auth.id != ""',
      fields: [
        { name: 'titulo', type: 'text', required: true, max: 200 },
        { name: 'indicador', type: 'text', required: true, max: 60 },
        { name: 'tipo', type: 'text', required: true, max: 20 },
        { name: 'valor_alvo', type: 'number' },
        { name: 'ativo', type: 'bool' },
      ],
    })
    app.save(metas)

    // ---------- v1_pesquisa_textos ----------
    const textos = new Collection({
      type: 'base',
      name: 'v1_pesquisa_textos',
      listRule: '@request.auth.id != ""',
      viewRule: '@request.auth.id != ""',
      createRule: '@request.auth.id != ""',
      updateRule: '@request.auth.id != ""',
      deleteRule: '@request.auth.id != ""',
      fields: [
        { name: 'chave', type: 'text', required: true, max: 80 },
        { name: 'conteudo', type: 'text', max: 5000 },
        { name: 'ativo', type: 'bool' },
      ],
    })
    app.save(textos)

    // ---------- semeadura: metas padrão + textos padrão ----------
    const seedMetas = [
      { titulo: 'Média geral alvo', indicador: 'media_geral', tipo: 'media', valor_alvo: 9.0 },
      {
        titulo: 'Índice de recomendação alvo',
        indicador: 'indice_recomendacao',
        tipo: 'indice',
        valor_alvo: 60,
      },
      {
        titulo: '% de notas 9-10 alvo',
        indicador: 'pct_9_10',
        tipo: 'percentual',
        valor_alvo: 70,
      },
      {
        titulo: '% de respostas com pedido de contato alvo',
        indicador: 'pct_pedido_contato',
        tipo: 'percentual',
        valor_alvo: 30,
      },
      {
        titulo: '% de itens em atenção alvo',
        indicador: 'pct_itens_atencao',
        tipo: 'percentual',
        valor_alvo: 0,
      },
      {
        titulo: '% de divergência de percepção alvo',
        indicador: 'pct_divergencia',
        tipo: 'percentual',
        valor_alvo: 0,
      },
    ]
    for (const m of seedMetas) {
      const rec = new Record(app.findCollectionByNameOrId('v1_pesquisa_metas'))
      rec.set('titulo', m.titulo)
      rec.set('indicador', m.indicador)
      rec.set('tipo', m.tipo)
      rec.set('valor_alvo', m.valor_alvo)
      rec.set('ativo', true)
      app.save(rec)
    }

    const seedTextos = [
      {
        chave: 'abertura_titulo',
        conteudo: 'Como foi sua experiência com a nossa entrega',
      },
      {
        chave: 'abertura_texto',
        conteudo:
          'São cerca de 4 minutos. Suas respostas chegam direto para mim. É com elas que eu ajusto a próxima entrega.',
      },
      {
        chave: 'instrucao_notas',
        conteudo:
          'Se algum item não se aplicou ao seu projeto, marque "Não se aplica". Não escolha um número por educação.',
      },
      {
        chave: 'aviso_condicional',
        conteudo:
          'Como você não participou da contratação, alguns itens começam marcados como "Não se aplica". Revise e ajuste se fizer sentido.',
      },
      {
        chave: 'agradecimento',
        conteudo:
          'Obrigado! Sua avaliação foi registrada e vai ajudar a ajustar a próxima entrega.',
      },
    ]
    for (const t of seedTextos) {
      const rec = new Record(app.findCollectionByNameOrId('v1_pesquisa_textos'))
      rec.set('chave', t.chave)
      rec.set('conteudo', t.conteudo)
      rec.set('ativo', true)
      app.save(rec)
    }
  },
  (app) => {
    // rollback
    for (const nome of ['v1_pesquisa_textos', 'v1_pesquisa_metas', 'v1_pesquisa_respostas']) {
      try {
        app.delete(app.findCollectionByNameOrId(nome))
      } catch (e) {}
    }
  },
)
