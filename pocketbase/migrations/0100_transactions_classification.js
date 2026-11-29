migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('v1_transactions')
    // O DRE (src/lib/financial.ts) classifica por este campo, mas ele nunca foi
    // criado na collection: o relatório caía sempre no fallback por `type` e
    // receita de venda se confundia com imposto e com CPV.
    if (!col.fields.getByName('classification')) {
      col.fields.add(
        new SelectField({
          name: 'classification',
          values: ['Receita de Venda', 'Despesa Operacional', 'Imposto', 'Investimento'],
          maxSelect: 1,
        }),
      )
    }
    app.save(col)
  },
  (app) => {
    const col = app.findCollectionByNameOrId('v1_transactions')
    if (col.fields.getByName('classification')) {
      col.fields.removeByName('classification')
    }
    app.save(col)
  },
)
