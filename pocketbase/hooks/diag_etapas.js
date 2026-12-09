// DIAGNÓSTICO TEMPORÁRIO — Onda 1 do CRM. APAGAR depois de ler.
// Usa a API de registros do PocketBase (a consulta SQL crua não roda neste runtime).
// Devolve SÓ contagens agregadas — nenhum dado de cliente.
routerAdd('GET', '/backend/v1/diag-etapas-0970394834019153cc60242092b427fc', (e) => {
  const res = {}

  function contar(nome, filtro) {
    try {
      res[nome] = filtro ? $app.countRecords('v1_deals', filtro) : $app.countRecords('v1_deals')
    } catch (err) {
      res[nome] = 'erro: ' + (err && err.message ? err.message : String(err))
    }
  }

  contar('total', '')
  contar('ganhos', "etapa_id = 'won'")
  contar('perdidos', "etapa_id = 'lost'")
  contar('sem_funil', "funil_id = ''")
  contar(
    'divergentes',
    "(stage = 'won' && etapa_id != 'won') || (stage = 'lost' && etapa_id != 'lost')",
  )
  contar('prospeccao', "etapa_id = 'prospeccao'")
  contar('reuniao', "etapa_id = 'reuniao'")
  contar('proposta', "etapa_id = 'proposta'")
  contar('negociacao', "etapa_id = 'negociacao'")
  contar('fechamento', "etapa_id = 'fechamento'")

  // Negócios que já foram movidos à mão: stage e etapa iguais e diferentes de resultado.
  const amostra = []
  try {
    const recs = $app.findRecordsByFilter('v1_deals', '', '-updated', 12, 0)
    for (let i = 0; i < recs.length; i++) {
      const r = recs[i]
      amostra.push({
        stage: r.getString('stage'),
        etapa_id: r.getString('etapa_id'),
        funil: r.getString('funil_id') ? 'sim' : 'nao',
      })
    }
  } catch (err) {
    res.amostra_erro = String(err)
  }
  res.amostra = amostra

  try {
    const fs = $app.findRecordsByFilter('v1_crm_funis', '', '', 0, 0)
    const funis = []
    for (let i = 0; i < fs.length; i++)
      funis.push({ nome: fs[i].getString('nome'), tipo: fs[i].getString('tipo') })
    res.funis = funis
  } catch (err) {
    res.funis = 'erro: ' + String(err)
  }

  return e.json(200, res)
})
