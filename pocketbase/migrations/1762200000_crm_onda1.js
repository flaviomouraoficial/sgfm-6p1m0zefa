// CRM Onda 1 — múltiplos funis e catálogo de motivos de perda.
// v1_crm_funis: funis com etapas JSON personalizáveis (B2B, B2C, Pós-venda).
// v1_crm_motivos_perda: catálogo de motivos de perda de negócio.
// v1_deals ganha funil_id (relation) e motivo_perda_id (relation).
// Idempotente: no-op em banco já migrado. Migrar deals existentes → funil B2B.
migrate(
  (app) => {
    const ADMIN_RULE =
      "@request.auth.role = 'admin' || @request.auth.email = 'flavio@trendconsultoria.com.br' || @request.auth.email = 'admin@grupoflaviomoura.com.br'"
    const RULES = {
      listRule: ADMIN_RULE,
      viewRule: ADMIN_RULE,
      createRule: ADMIN_RULE,
      updateRule: ADMIN_RULE,
      deleteRule: ADMIN_RULE,
    }

    // ------------------------------------------------------------------
    // 1. v1_crm_funis
    // ------------------------------------------------------------------
    try {
      app.findCollectionByNameOrId('v1_crm_funis')
    } catch (_) {
      app.save(
        new Collection({
          name: 'v1_crm_funis',
          type: 'base',
          ...RULES,
          fields: [
            { name: 'nome', type: 'text', required: true, max: 120 },
            {
              name: 'tipo',
              type: 'select',
              values: ['b2b', 'b2c', 'posvenda'],
              required: true,
              maxSelect: 1,
            },
            { name: 'etapas_json', type: 'json' },
            { name: 'ativo', type: 'bool' },
            { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
            { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
          ],
          indexes: ['CREATE UNIQUE INDEX idx_crm_funis_nome ON v1_crm_funis (nome)'],
        }),
      )
    }

    // ------------------------------------------------------------------
    // 2. v1_crm_motivos_perda
    // ------------------------------------------------------------------
    try {
      app.findCollectionByNameOrId('v1_crm_motivos_perda')
    } catch (_) {
      app.save(
        new Collection({
          name: 'v1_crm_motivos_perda',
          type: 'base',
          ...RULES,
          fields: [
            { name: 'nome', type: 'text', required: true, max: 120 },
            { name: 'ativo', type: 'bool' },
            { name: 'ordem', type: 'number' },
            { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
            { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
          ],
          indexes: ['CREATE UNIQUE INDEX idx_crm_motivos_nome ON v1_crm_motivos_perda (nome)'],
        }),
      )
    }

    // ------------------------------------------------------------------
    // 3. Seed dos funis com as etapas exatas definidas pelo usuário
    // ------------------------------------------------------------------
    const funisSeed = [
      {
        nome: 'B2B Consultivo',
        tipo: 'b2b',
        etapas: [
          { id: 'prospeccao', label: 'Prospecção', color: '#94a3b8' },
          { id: 'reuniao', label: 'Reunião de Diagnóstico', color: '#3b82f6' },
          { id: 'proposta', label: 'Proposta Customizada', color: '#f59e0b' },
          { id: 'negociacao', label: 'Negociação', color: '#8b5cf6' },
          { id: 'fechamento', label: 'Fechamento', color: '#22c55e' },
        ],
      },
      {
        nome: 'B2C Rápido',
        tipo: 'b2c',
        etapas: [
          { id: 'lead_evento', label: 'Lead de Evento/Isca', color: '#94a3b8' },
          { id: 'aplicacao', label: 'Aplicação/Carrinho', color: '#3b82f6' },
          { id: 'pagamento', label: 'Pagamento', color: '#f59e0b' },
          { id: 'matriculado', label: 'Matriculado', color: '#22c55e' },
        ],
      },
      {
        nome: 'Pós-venda / Renovação',
        tipo: 'posvenda',
        etapas: [
          { id: 'acompanhamento', label: 'Acompanhamento de turma', color: '#94a3b8' },
          { id: 'oferta_avancada', label: 'Oferta de Mentoria Avançada', color: '#8b5cf6' },
        ],
      },
    ]

    const funisCol = app.findCollectionByNameOrId('v1_crm_funis')
    const idsPorTipo = {}
    for (const f of funisSeed) {
      let rec = null
      try {
        rec = app.findFirstRecordByFilter('v1_crm_funis', 'nome = {:n}', { n: f.nome })
      } catch (_) {}
      if (!rec) {
        rec = new Record(funisCol)
        rec.set('nome', f.nome)
        rec.set('tipo', f.tipo)
        rec.set('etapas_json', JSON.stringify(f.etapas))
        rec.set('ativo', true)
        app.save(rec)
        console.log('crm_onda1: funil criado: ' + f.nome)
      }
      idsPorTipo[f.tipo] = rec.id
    }

    // ------------------------------------------------------------------
    // 4. Seed do catálogo de motivos de perda (idempotente)
    // ------------------------------------------------------------------
    const motivosSeed = [
      'Preço',
      'Prazo',
      'Concorrência',
      'Orçamento sem verba',
      'Não é prioridade agora',
      'Sem resposta',
      'Perdeu para não especialista',
      'Outro',
    ]
    const motCol = app.findCollectionByNameOrId('v1_crm_motivos_perda')
    for (let i = 0; i < motivosSeed.length; i++) {
      const nome = motivosSeed[i]
      let existe = []
      try {
        existe = app.findRecordsByFilter('v1_crm_motivos_perda', 'nome = {:n}', '', 1, 0, {
          n: nome,
        })
      } catch (_) {}
      if (existe.length === 0) {
        const rec = new Record(motCol)
        rec.set('nome', nome)
        rec.set('ativo', true)
        rec.set('ordem', i + 1)
        app.save(rec)
      }
    }

    // ------------------------------------------------------------------
    // 5. Campos em v1_deals: funil_id, etapa_id, motivo_perda_id, fechado_em
    // ------------------------------------------------------------------
    const dealsCol = app.findCollectionByNameOrId('v1_deals')
    const funisColId = funisCol.id
    const motColId = motCol.id
    let mudouDeals = false
    // Formato comprovado do projeto (0010_update_transactions.js): getByName
    // no campo existente e col.fields.add(new XxxField({...})). O nome vem do
    // objeto simples (não de field.get(...), que não existe nesta plataforma).
    const addField = (nome, field) => {
      if (!dealsCol.fields.getByName(nome)) {
        dealsCol.fields.add(field)
        mudouDeals = true
      }
    }
    addField(
      'funil_id',
      new RelationField({
        name: 'funil_id',
        collectionId: funisColId,
        maxSelect: 1,
        cascadeDelete: false,
      }),
    )
    addField('etapa_id', new TextField({ name: 'etapa_id', max: 100 }))
    addField(
      'motivo_perda_id',
      new RelationField({
        name: 'motivo_perda_id',
        collectionId: motColId,
        maxSelect: 1,
        cascadeDelete: false,
      }),
    )
    addField('fechado_em', new DateField({ name: 'fechado_em' }))
    if (mudouDeals) app.save(dealsCol)

    // ------------------------------------------------------------------
    // 6. Migrar deals existentes para o funil B2B (mapeando stages legados)
    // ------------------------------------------------------------------
    const mapaLegado = {
      lead: 'prospeccao',
      contact: 'reuniao',
      proposal: 'proposta',
      negotiation: 'negociacao',
      won: 'fechamento',
      lost: 'prospeccao',
    }
    try {
      const deals = app.findRecordsByFilter('v1_deals', 'funil_id = ""', '', 0, 0)
      for (const d of deals) {
        d.set('funil_id', idsPorTipo['b2b'])
        const stageLegado = d.getString('stage')
        if (d.getString('etapa_id') === '' && mapaLegado[stageLegado]) {
          d.set('etapa_id', mapaLegado[stageLegado])
        }
        if (stageLegado === 'won' && d.getDateTimeString('fechado_em') === '') {
          d.set('fechado_em', new Date().toISOString().replace('T', ' ').substring(0, 19))
        }
        app.save(d)
      }
    } catch (err) {
      console.log('crm_onda1: migração de deals: ' + err)
    }

    app.logger().info('crm_onda1: migração aplicada')
  },
  (app) => {
    const nomes = ['v1_crm_motivos_perda', 'v1_crm_funis']
    for (const n of nomes) {
      try {
        app.delete(app.findCollectionByNameOrId(n))
      } catch (_) {}
    }
    // Campos de v1_deals mantidos no rollback para não perder dados.
  },
)
