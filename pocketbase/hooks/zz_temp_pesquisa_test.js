// HOOK TEMPORÁRIO DE TESTE — v4 (execução top-level no load do arquivo)
// Grava 4 registros de teste em v1_pesquisa_respostas, valida os 3 testes
// funcionais com asserções (qualquer falha lança erro e FALHA O DEPLOY,
// que é o canal de verificação disponível neste ambiente), apaga os
// registros e confirma a coleção vazia — tudo em uma única execução.
// O arquivo é REMOVIDO do projeto ao fim do teste.

const COLECAO = 'v1_pesquisa_respostas'

function normalizar(s) {
  return (s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, '')
    .trim()
}
function notaValida(v) {
  return typeof v === 'number' && !isNaN(v) && v >= 0 && v <= 10
}
function mediaValores(valores) {
  const validos = valores.filter(notaValida)
  if (validos.length === 0) return null
  const soma = validos.reduce((a, b) => a + b, 0)
  return Math.round((soma / validos.length) * 100) / 100
}
function pct9a10(valores) {
  const validos = valores.filter(notaValida)
  if (validos.length === 0) return null
  const altos = validos.filter((v) => v >= 9).length
  return Math.round((altos / validos.length) * 1000) / 10
}
function indiceRecomendacao(valores) {
  const validos = valores.filter(notaValida)
  if (validos.length === 0) return null
  const promotores = validos.filter((v) => v >= 9).length
  const detratores = validos.filter((v) => v <= 6).length
  return Math.round(((promotores - detratores) / validos.length) * 1000) / 10
}
function porProjeto(respostas) {
  const grupos = new Map()
  for (const r of respostas) {
    const k = r.chave_projeto || ''
    if (!k) continue
    const arr = grupos.get(k) || []
    arr.push(r)
    grupos.set(k, arr)
  }
  const linhas = []
  for (const [chave, arr] of grupos.entries()) {
    const validas = arr.map((r) => r.nota_geral).filter(notaValida)
    const amplitude =
      validas.length >= 2
        ? Math.round((Math.max(...validas) - Math.min(...validas)) * 100) / 100
        : null
    linhas.push({
      chave,
      projeto: arr[0] ? arr[0].tema_projeto || chave : chave,
      respondentes: arr.length,
      mediaGeral: mediaValores(arr.map((r) => r.nota_geral)),
      indiceRecomendacao: indiceRecomendacao(arr.map((r) => r.nota_recomendacao)),
      amplitude,
      divergencia: amplitude !== null && amplitude > 3,
      umRespondente: arr.length === 1,
    })
  }
  return linhas.sort((a, b) => b.respondentes - a.respondentes)
}
function resumir(respostas) {
  const notasGerais = respostas.map((r) => r.nota_geral)
  const recomendacoes = respostas.map((r) => r.nota_recomendacao)
  const projetos = new Set(respostas.map((r) => r.chave_projeto || ''))
  projetos.delete('')
  return {
    totalRespostas: respostas.length,
    totalProjetos: projetos.size,
    mediaGeral: mediaValores(notasGerais),
    indiceRecomendacao: indiceRecomendacao(recomendacoes),
    pct9a10: pct9a10(notasGerais),
  }
}
function filtrarAlertas(respostas) {
  return respostas.filter((r) => {
    const rec = r.nota_recomendacao
    const geral = r.nota_geral
    return (notaValida(rec) && rec <= 6) || (notaValida(geral) && geral < 7)
  })
}
function agregarItem(campo, respostas) {
  const valores = respostas.map((r) => r[campo])
  const totalValidas = valores.filter(notaValida).length
  const totalNA = valores.filter((v) => v === null || v === undefined).length
  const media = mediaValores(valores)
  let status = 'ok'
  if (media === null) status = 'ok'
  else if (totalValidas > 0 && totalNA / (totalValidas + totalNA) > 0.4) status = 'base-pequena'
  else if (media < 7) status = 'atencao'
  else if (media >= 8 && (pct9a10(valores) || 0) < 50) status = 'morno'
  return { campo, media, totalValidas, totalNA, status }
}
function assercao(cond, msg) {
  if (!cond) {
    throw new Error('FALHA DE TESTE: ' + msg)
  }
}
function criarResposta(app, dados) {
  const col = app.findCollectionByNameOrId(COLECAO)
  const record = new Record(col)
  record.set('empresa', dados.empresa)
  record.set('nome_respondente', dados.nome)
  record.set('email', dados.email)
  record.set('cargo', dados.cargo)
  record.set('tipo_entrega', dados.tipo)
  record.set('tema_projeto', dados.tema)
  record.set('mes_ano_entrega', dados.mesAno)
  record.set('papel_contratacao', 'Decidi sozinho')
  record.set('motivo_nota', 'registro de teste funcional')
  record.set(
    'chave_projeto',
    normalizar(dados.empresa) + '|' + normalizar(dados.tema) + '|' + normalizar(dados.mesAno),
  )
  const notas = dados.notas || {}
  for (const k of Object.keys(notas)) {
    record.set(k, notas[k])
  }
  app.save(record)
  // Campos de "Não se aplica" precisam ficar NULL de verdade no banco
  // (record.set com null pode virar 0 em campo number — forçamos via SQL).
  for (const k of dados.camposNA || []) {
    app
      .db()
      .newQuery('UPDATE {{' + COLECAO + '}} SET [[' + k + ']] = NULL WHERE [[id]] = {:id}')
      .bind({ id: record.id })
      .execute()
  }
  return record
}

// ================= EXECUÇÃO =================

try {
  // Defensivo: apaga resíduos de rodadas anteriores antes de começar
  const residuos = $app.findRecordsByFilter(COLECAO, "empresa ~ 'Empresa Teste'", '', 200, 0)
  for (const rec of residuos) {
    try {
      $app.delete(rec)
    } catch (_) {}
  }

  // ---- TESTE 1: agrupamento por projeto ----
  const r1a = criarResposta($app, {
    empresa: 'Empresa Teste A',
    nome: 'Maria Teste',
    email: 'maria.teste@exemplo.com',
    cargo: 'RH ou Gente',
    tipo: 'Treinamento in company',
    tema: 'Liderança',
    mesAno: '2026-11',
    notas: {
      aderencia_proposta: 9,
      cumprimento_prazos: 9,
      qualidade_tecnica: 9,
      conhecimento_instrutor: 9,
      conducao_facilitador: 9,
      carga_horaria: 9,
      material_apoio: 9,
      relacionamento_consultor: 9,
      comunicacao_previa: 9,
      rotinas_administrativas: 9,
      resolucao_problemas: 9,
      valor_investimento: 9,
      nota_geral: 9,
      nota_recomendacao: 9,
      quer_contato: 'Não',
    },
  })
  const r1b = criarResposta($app, {
    empresa: 'Empresa Teste A',
    nome: 'João Teste',
    email: 'joao.teste@exemplo.com',
    cargo: 'Diretoria ou Gestão',
    tipo: 'Treinamento in company',
    tema: 'Liderança',
    mesAno: '2026-11',
    notas: {
      aderencia_proposta: 7,
      cumprimento_prazos: 7,
      qualidade_tecnica: 7,
      conhecimento_instrutor: 7,
      conducao_facilitador: 7,
      carga_horaria: 7,
      material_apoio: 7,
      relacionamento_consultor: 7,
      comunicacao_previa: 7,
      rotinas_administrativas: 7,
      resolucao_problemas: 7,
      valor_investimento: 7,
      nota_geral: 7,
      nota_recomendacao: 7,
      quer_contato: 'Não',
    },
  })
  const chaveEsperada =
    normalizar('Empresa Teste A') + '|' + normalizar('Liderança') + '|' + normalizar('2026-11')
  const chave1a = r1a.getString('chave_projeto')
  const chave1b = r1b.getString('chave_projeto')
  assercao(chave1a === chaveEsperada, 'TESTE 1: chave 1a=' + chave1a + ' esperada=' + chaveEsperada)
  assercao(
    chave1a === chave1b,
    'TESTE 1: chaves diferentes entre as 2 respostas: ' + chave1a + ' vs ' + chave1b,
  )
  const t1 = $app.findRecordsByFilter(COLECAO, "empresa = 'Empresa Teste A'", '', 10, 0)
  const gruposT1 = porProjeto(
    t1.map((r) => ({
      chave_projeto: r.getString('chave_projeto'),
      tema_projeto: r.getString('tema_projeto'),
      nome_respondente: r.getString('nome_respondente'),
      nota_geral: r.getNumber('nota_geral'),
      nota_recomendacao: r.getNumber('nota_recomendacao'),
    })),
  )
  assercao(gruposT1.length === 1, 'TESTE 1: esperado 1 projeto agrupado, veio ' + gruposT1.length)
  assercao(
    gruposT1[0].respondentes === 2,
    'TESTE 1: esperado 2 respondentes, veio ' + gruposT1[0].respondentes,
  )
  assercao(
    gruposT1[0].mediaGeral === 8,
    'TESTE 1: média geral do projeto esperada 8 (9 e 7), veio ' + gruposT1[0].mediaGeral,
  )
  assercao(
    gruposT1[0].indiceRecomendacao === 50,
    'TESTE 1: índice recomendação esperado 50, veio ' + gruposT1[0].indiceRecomendacao,
  )
  assercao(
    gruposT1[0].amplitude === 2 && gruposT1[0].divergencia === false,
    'TESTE 1: amplitude esperada 2 (sem divergência), veio ' +
      JSON.stringify({ amplitude: gruposT1[0].amplitude, divergencia: gruposT1[0].divergencia }),
  )
  $app.logger().info('TESTE-PESQUISA TESTE1 OK: 1 projeto, 2 respondentes, chave=' + chave1a)

  // ---- TESTE 2: "Não se aplica" (null) não derruba média ----
  const r2 = criarResposta($app, {
    empresa: 'Empresa Teste B',
    nome: 'Pedro Teste',
    email: 'pedro.teste@exemplo.com',
    cargo: 'Marketing',
    tipo: 'Mentoria',
    tema: 'Comunicação',
    mesAno: '2026-11',
    camposNA: ['carga_horaria', 'material_apoio'],
    notas: {
      aderencia_proposta: 8,
      cumprimento_prazos: 8,
      qualidade_tecnica: 8,
      conhecimento_instrutor: 8,
      conducao_facilitador: 8,
      carga_horaria: 0,
      material_apoio: 0,
      relacionamento_consultor: 8,
      comunicacao_previa: 8,
      rotinas_administrativas: 8,
      resolucao_problemas: 8,
      valor_investimento: 8,
      nota_geral: 8,
      nota_recomendacao: 8,
      quer_contato: 'Não',
    },
  })
  const t2 = $app.findRecordsByFilter(COLECAO, "empresa = 'Empresa Teste B'", '', 10, 0)
  assercao(t2.length === 1, 'TESTE 2: resposta B não encontrada')
  const cargaBruta = t2[0].get('carga_horaria')
  const materialBruta = t2[0].get('material_apoio')
  assercao(
    cargaBruta === null || cargaBruta === undefined,
    'TESTE 2: carga_horaria deveria ser NULL no banco, veio ' + JSON.stringify(cargaBruta),
  )
  assercao(
    materialBruta === null || materialBruta === undefined,
    'TESTE 2: material_apoio deveria ser NULL no banco, veio ' + JSON.stringify(materialBruta),
  )
  const cargaT2 = agregarItem(
    'carga_horaria',
    t2.map((r) => ({ carga_horaria: r.get('carga_horaria') })),
  )
  const materialT2 = agregarItem(
    'material_apoio',
    t2.map((r) => ({ material_apoio: r.get('material_apoio') })),
  )
  assercao(
    cargaT2.media === 8,
    'TESTE 2: média carga_horaria esperada 8 (só nota válida), veio ' + cargaT2.media,
  )
  assercao(
    cargaT2.totalValidas === 1 && cargaT2.totalNA === 1,
    'TESTE 2: carga esperada 1 válida + 1 NA, veio ' + JSON.stringify(cargaT2),
  )
  assercao(
    cargaT2.status === 'base-pequena',
    'TESTE 2: status esperado base-pequena (50% NA), veio ' + cargaT2.status,
  )
  assercao(
    materialT2.media === 8 && materialT2.status === 'base-pequena',
    'TESTE 2: material_apoio esperado média 8 / base-pequena, veio ' + JSON.stringify(materialT2),
  )
  const geralT2 = mediaValores(t2.map((r) => r.getNumber('nota_geral')))
  assercao(geralT2 === 8, 'TESTE 2: nota_geral da resposta B esperada 8, veio ' + geralT2)
  $app
    .logger()
    .info(
      'TESTE-PESQUISA TESTE2 OK: carga_horaria=' +
        cargaT2.media +
        ' material_apoio=' +
        materialT2.media +
        ' (NA fora do denominador, status base-pequena)',
    )

  // ---- TESTE 3: dois sinais independentes (nota 9 / recomendação 5) ----
  const r3 = criarResposta($app, {
    empresa: 'Empresa Teste C',
    nome: 'Ana Teste',
    email: 'ana.teste@exemplo.com',
    cargo: 'Compras ou Suprimentos',
    tipo: 'Palestra',
    tema: 'Negociação',
    mesAno: '2026-11',
    notas: {
      aderencia_proposta: 8,
      cumprimento_prazos: 8,
      qualidade_tecnica: 8,
      conhecimento_instrutor: 8,
      conducao_facilitador: 8,
      carga_horaria: 8,
      material_apoio: 8,
      relacionamento_consultor: 8,
      comunicacao_previa: 8,
      rotinas_administrativas: 8,
      resolucao_problemas: 8,
      valor_investimento: 8,
      nota_geral: 9,
      nota_recomendacao: 5,
      quer_contato: 'Sim',
    },
  })
  const t3 = $app.findRecordsByFilter(COLECAO, "empresa = 'Empresa Teste C'", '', 10, 0)
  assercao(t3.length === 1, 'TESTE 3: resposta C não encontrada')
  const resp3 = t3.map((r) => ({
    id: r.id,
    empresa: r.getString('empresa'),
    tema_projeto: r.getString('tema_projeto'),
    nome_respondente: r.getString('nome_respondente'),
    nota_geral: r.getNumber('nota_geral'),
    nota_recomendacao: r.getNumber('nota_recomendacao'),
    chave_projeto: r.getString('chave_projeto'),
  }))
  const resumoT3 = resumir(resp3)
  assercao(resumoT3.mediaGeral === 9, 'TESTE 3: mediaGeral esperada 9, veio ' + resumoT3.mediaGeral)
  assercao(
    resumoT3.indiceRecomendacao === -100,
    'TESTE 3: indiceRecomendacao esperado -100 (1 detrator), veio ' + resumoT3.indiceRecomendacao,
  )
  assercao(resumoT3.pct9a10 === 100, 'TESTE 3: pct9a10 esperado 100, veio ' + resumoT3.pct9a10)
  const alertasT3 = filtrarAlertas(resp3)
  assercao(
    alertasT3.length === 1,
    'TESTE 3: esperado 1 alerta (rec 5 <= 6), veio ' + alertasT3.length,
  )
  assercao(
    alertasT3[0].nota_geral === 9,
    'TESTE 3: alerta deve preservar nota_geral 9 (sinais coexistem), veio ' +
      alertasT3[0].nota_geral,
  )
  assercao(
    alertasT3[0].nota_recomendacao === 5,
    'TESTE 3: alerta deve carregar nota_recomendacao 5, veio ' + alertasT3[0].nota_recomendacao,
  )
  $app
    .logger()
    .info(
      'TESTE-PESQUISA TESTE3 OK: mediaGeral=9 e indiceRecomendacao=-100 independentes; alerta 48h ativo com nota_geral 9 preservada',
    )

  // ---- LIMPEZA: apaga TODOS os registros de teste e confirma vazio ----
  const todos = $app.findRecordsByFilter(COLECAO, "empresa ~ 'Empresa Teste'", '', 200, 0)
  let apagados = 0
  for (const rec of todos) {
    try {
      $app.delete(rec)
      apagados++
    } catch (_) {}
  }
  const restantes = $app.countRecords(COLECAO)
  assercao(restantes === 0, 'LIMPEZA: coleção deveria ficar vazia, restaram ' + restantes)
  $app
    .logger()
    .info(
      'TESTE-PESQUISA LIMPEZA OK: ' +
        apagados +
        ' registros de teste apagados; coleção vazia (' +
        restantes +
        ' restantes)',
    )

  $app.logger().info('TESTE-PESQUISA: TODOS OS 3 TESTES PASSARAM E A LIMPEZA FOI CONCLUÍDA')
} catch (err) {
  // Garante que nada de teste sobra mesmo se uma asserção falhar
  try {
    const sobra = $app.findRecordsByFilter(COLECAO, "empresa ~ 'Empresa Teste'", '', 200, 0)
    for (const rec of sobra) {
      try {
        $app.delete(rec)
      } catch (_) {}
    }
    $app
      .logger()
      .info(
        'TESTE-PESQUISA: limpeza de segurança após falha — ' +
          $app.countRecords(COLECAO) +
          ' restantes',
      )
  } catch (_) {}
  $app.logger().error('TESTE-PESQUISA FALHOU: ' + (err && err.message ? err.message : String(err)))
  throw err
}
