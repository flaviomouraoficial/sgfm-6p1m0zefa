migrate(
  (app) => {
    // O campo date era opcional, então a conciliação e a importação gravavam
    // registros sem data. A tela tenta formatar e mostra "invalid date".
    // Tornar o campo obrigatório impede que o problema volte.
    const col = app.findCollectionByNameOrId('v1_transactions')
    const campo = col.fields.getByName('date')
    if (campo) {
      campo.required = true
      app.save(col)
    }
  },
  (app) => {
    const col = app.findCollectionByNameOrId('v1_transactions')
    const campo = col.fields.getByName('date')
    if (campo) {
      campo.required = false
      app.save(col)
    }
  },
)
