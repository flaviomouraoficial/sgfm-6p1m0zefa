// Lib de pontuação da pesquisa de satisfação do contratante.
// Regra central: "Não se aplica" é representado por null e NUNCA entra em média
// nem em percentual (excluído do denominador).

export type Nota = number | null

export const ITENS_NOTA = [
  { campo: 'aderencia_proposta', rotulo: 'Aderência ao que foi proposto' },
  { campo: 'cumprimento_prazos', rotulo: 'Cumprimento de prazos' },
  { campo: 'qualidade_tecnica', rotulo: 'Qualidade técnica do conteúdo' },
  { campo: 'conhecimento_instrutor', rotulo: 'Conhecimento do instrutor' },
  { campo: 'conducao_facilitador', rotulo: 'Condução do facilitador' },
  { campo: 'carga_horaria', rotulo: 'Carga horária' },
  { campo: 'material_apoio', rotulo: 'Material de apoio' },
  { campo: 'relacionamento_consultor', rotulo: 'Relacionamento com o consultor' },
  { campo: 'comunicacao_previa', rotulo: 'Comunicação e alinhamento prévio' },
  { campo: 'rotinas_administrativas', rotulo: 'Rotinas administrativas' },
  { campo: 'resolucao_problemas', rotulo: 'Resolução de problemas' },
  { campo: 'valor_investimento', rotulo: 'Relação entre valor e investimento' },
  { campo: 'nota_geral', rotulo: 'Nota geral do projeto' },
] as const

export type CampoItem = (typeof ITENS_NOTA)[number]['campo']

// Itens que NÃO aceitam "Não se aplica"
export const ITENS_SEM_NA: CampoItem[] = ['nota_geral']

// Texto de ajuda exibido abaixo do enunciado de cada item de escala (pt-BR).
// Traz exemplo do que significa nota baixa vs. nota alta.
export const HELPERS_ITEM: Record<CampoItem, string> = {
  aderencia_proposta:
    'Pense se o que foi entregue bateu com o que estava na proposta que você aprovou. Nota baixa: veio coisa fora do combinado. Nota alta: era exatamente o que a proposta prometia.',
  cumprimento_prazos:
    'Datas combinadas (início, cronograma, fechamento) foram respeitadas? Nota baixa: atrasos que atrapalharam sua operação. Nota alta: tudo no dia e hora acertados.',
  qualidade_tecnica:
    'Profundidade e atualização do conteúdo. Nota baixa: básico, genérico ou desatualizado. Nota alta: conteúdo denso, atual e aplicável ao seu dia a dia.',
  conhecimento_instrutor:
    'Domínio de quem conduziu sobre o tema. Nota baixa: travava em perguntas mais profundas. Nota alta: respondia com segurança, dados e exemplos próprios.',
  conducao_facilitador:
    'Como as atividades e discussões foram conduzidas. Nota baixa: monótono ou disperso. Nota alta: condução fluida, todo mundo participou e o ritmo funcionou.',
  carga_horaria:
    'Se a duração fez sentido para o conteúdo. Nota baixa: correu (ou se estendeu) demais. Nota alta: tempo suficiente para absorver sem cansar à toa.',
  material_apoio:
    'Qualidade de slides, apostilas, planilhas e templates entregues. Nota baixa: material genérico ou com erros. Nota alta: material pronto para usar no dia seguinte.',
  relacionamento_consultor:
    'Relação com quem acompanhou você antes, durante e depois. Nota baixa: difícil de contato ou impessoal. Nota alta: presente, acessível e atento aos detalhes.',
  comunicacao_previa:
    'Alinhamento antes da entrega: agenda, logística, expectativas. Nota baixa: faltou informação ou confirmação. Nota alta: tudo combinado e confirmado com antecedência.',
  rotinas_administrativas:
    'Contratos, notas fiscais, faturamento e ajustes de agenda. Nota baixa: burocracia lenta ou cheia de retrabalho. Nota alta: simples, rápido e sem surpresa.',
  resolucao_problemas:
    'Como imprevistos foram tratados. Nota baixa: o problema ficou para você resolver. Nota alta: resolveram rápido e com transparência.',
  valor_investimento:
    'Custo-benefício do que você pagou. Nota baixa: caro pelo que entregou. Nota alta: o retorno justifica cada real investido.',
  nota_geral:
    'Sua nota geral para o projeto inteiro, somando tudo. Este item não aceita "Não se aplica".',
}

export const CARGOS = [
  'RH ou Gente',
  'Marketing',
  'Diretoria ou Gestão',
  'Compras ou Suprimentos',
  'Outro',
] as const

export const TIPOS_ENTREGA = [
  'Palestra',
  'Treinamento in company',
  'Mentoria',
  'Consultoria ou Conselho',
  'Outro',
] as const

export const PAPEIS_CONTRATACAO = [
  'Decidi sozinho',
  'Participei da decisão',
  'Indiquei ou influenciei internamente',
  'Recebi a entrega mas não participei da contratação',
] as const

export const OPCAO_NA = 'na'

export const FATORES_DECISAO = [
  { id: 'conhecimento_previo', rotulo: 'Conhecimento prévio do meu trabalho' },
  { id: 'indicacao_confianca', rotulo: 'Indicação de alguém de confiança' },
  { id: 'dominio_conteudo', rotulo: 'Domínio demonstrado sobre o conteúdo' },
  { id: 'confianca_profissional', rotulo: 'Confiança no profissional' },
  { id: 'customizacao_proposta', rotulo: 'Customização da proposta' },
  { id: 'preco_condicoes', rotulo: 'Preço e condições de pagamento' },
  { id: 'abordagem_proposta', rotulo: 'Abordagem e formato da proposta' },
  { id: 'reputacao_autoridade', rotulo: 'Reputação e autoridade no tema' },
  { id: 'relacionamento_anterior', rotulo: 'Relacionamento anterior comigo' },
  { id: 'exigencia_interna', rotulo: 'Exigência ou indicação interna na empresa' },
  { id: 'outro', rotulo: 'Outro motivo' },
] as const

export const ORIGENS_CONTATO = [
  'Indicação de terceiros',
  'LinkedIn',
  'Meus livros',
  'Evento ou palestra anterior',
  'Site ou busca na internet',
  'Relacionamento anterior',
  'Outro',
] as const

export const OPCOES_DEPOIMENTO = [
  'Sim, sem citar números internos',
  'Sim, com meu nome e empresa',
  'Prefiro conversar antes',
  'Não',
] as const

export const OPCOES_CONTATO = ['Sim', 'Não', 'Talvez mais adiante'] as const

export interface RegistroResposta {
  id: string
  // ATENÇÃO: a coleção v1_pesquisa_respostas NÃO tem autodate created/updated.
  // A data própria do registro é `criado_em` (autodate). Nunca use sort nem o
  // campo "created" em queries contra essa coleção — a API responde 400.
  criado_em?: string
  created?: string
  empresa?: string
  nome_respondente?: string
  cargo?: string
  tipo_entrega?: string
  tema_projeto?: string
  mes_ano_entrega?: string
  chave_projeto?: string
  nota_recomendacao?: Nota
  quer_contato?: string
  [campo: string]: unknown
}

export interface AgregadoItem {
  campo: CampoItem
  rotulo: string
  media: number | null // média das respostas válidas (null = sem respostas)
  pct9a10: number | null
  totalValidas: number
  totalNA: number
  status: 'ok' | 'morno' | 'atencao' | 'base-pequena'
  foraRanking: boolean
}

export function chaveProjeto(empresa: string, tema: string, mesAno: string): string {
  const norm = (s: string) =>
    (s || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/\s+/g, '')
      .trim()
  return `${norm(empresa)}|${norm(tema)}|${norm(mesAno)}`
}

export function notaValida(v: unknown): v is number {
  return typeof v === 'number' && !isNaN(v) && v >= 0 && v <= 10
}

/** Média excluindo null ("Não se aplica") e valores inválidos. */
export function mediaValores(valores: Nota[]): number | null {
  const validos = valores.filter(notaValida)
  if (validos.length === 0) return null
  const soma = validos.reduce((a, b) => a + b, 0)
  return Math.round((soma / validos.length) * 100) / 100
}

/** % de notas 9-10 entre as válidas; null se não houver respostas válidas. */
export function pct9a10(valores: Nota[]): number | null {
  const validos = valores.filter(notaValida)
  if (validos.length === 0) return null
  const altos = validos.filter((v) => v >= 9).length
  return Math.round((altos / validos.length) * 1000) / 10
}

/** Índice de recomendação = % de 9-10 menos % de 0-6 (entre as válidas). */
export function indiceRecomendacao(valores: Nota[]): number | null {
  const validos = valores.filter(notaValida)
  if (validos.length === 0) return null
  const promotores = validos.filter((v) => v >= 9).length
  const detratores = validos.filter((v) => v <= 6).length
  return Math.round(((promotores - detratores) / validos.length) * 1000) / 10
}

export function mediaGeralRespondente(notaGeral: Nota): number | null {
  return notaValida(notaGeral) ? notaGeral : null
}

export function indiceRecomendacaoRespondente(nota: Nota): number | null {
  if (!notaValida(nota)) return null
  // Por respondente: 100 se 9-10, -100 se 0-6, 0 caso contrário.
  return nota >= 9 ? 100 : nota <= 6 ? -100 : 0
}

export function statusItem(a: AgregadoItem): AgregadoItem['status'] {
  if (a.media === null) return 'ok'
  if (a.totalValidas > 0 && a.totalNA / (a.totalValidas + a.totalNA) > 0.4) return 'base-pequena'
  if (a.media < 7) return 'atencao'
  if (a.media >= 8 && (a.pct9a10 ?? 0) < 50) return 'morno'
  return 'ok'
}

export function agregarItem(
  campo: CampoItem,
  rotulo: string,
  respostas: RegistroResposta[],
): AgregadoItem {
  const valores = respostas.map((r) => r[campo] as Nota)
  const totalValidas = valores.filter(notaValida).length
  const totalNA = valores.filter((v) => v === null || v === undefined).length
  const media = mediaValores(valores)
  const pct = pct9a10(valores)
  const base: AgregadoItem = {
    campo,
    rotulo,
    media,
    pct9a10: pct,
    totalValidas,
    totalNA,
    status: 'ok',
    foraRanking: false,
  }
  base.status = statusItem(base)
  base.foraRanking = base.status === 'base-pequena'
  return base
}

export function agregarItens(respostas: RegistroResposta[]): AgregadoItem[] {
  return ITENS_NOTA.map((i) => agregarItem(i.campo, i.rotulo, respostas))
}

export interface ResumoFiltrado {
  totalRespostas: number
  totalProjetos: number
  totalEmpresas: number
  mediaGeral: number | null
  indiceRecomendacao: number | null
  pct9a10: number | null
  pctPedidoContato: number | null
}

export function resumir(respostas: RegistroResposta[]): ResumoFiltrado {
  const notasGerais = respostas.map((r) => r['nota_geral'] as Nota)
  const recomendacoes = respostas.map((r) => r['nota_recomendacao'] as Nota)
  const comContato = respostas.filter((r) => (r['quer_contato'] || '') === 'Sim').length
  const empresas = new Set(respostas.map((r) => (r['empresa'] || '').trim().toLowerCase()))
  empresas.delete('')
  const projetos = new Set(respostas.map((r) => r['chave_projeto'] || r['id_projeto'] || ''))
  projetos.delete('')
  return {
    totalRespostas: respostas.length,
    totalProjetos: projetos.size,
    totalEmpresas: empresas.size,
    mediaGeral: mediaValores(notasGerais),
    indiceRecomendacao: indiceRecomendacao(recomendacoes),
    pct9a10: pct9a10(notasGerais),
    pctPedidoContato:
      respostas.length === 0 ? null : Math.round((comContato / respostas.length) * 1000) / 10,
  }
}

export function estaNoAlvo(realizado: number | null, alvo: number | null): boolean {
  if (realizado === null || alvo === null) return false
  return realizado >= alvo
}

export function fmtNum(v: number | null | undefined, casas = 1): string {
  if (v === null || v === undefined || isNaN(v as number)) return '—'
  return (v as number).toFixed(casas).replace('.', ',')
}

export function fmtPct_(v: number | null | undefined): string {
  if (v === null || v === undefined || isNaN(v as number)) return '—'
  return `${fmtNum(v)}%`
}

// ---------- filtros de período ----------

export interface FiltroPainel {
  periodo: 'mes' | 'trimestre' | 'ano' | 'personalizado' | 'historico'
  referencia?: string // 'YYYY-MM' para mes/trimestre/ano (primeiro mês do período)
  de?: string // 'YYYY-MM-DD' (personalizado)
  ate?: string // 'YYYY-MM-DD' (personalizado)
  empresa?: string
  projeto?: string // chave_projeto
  tipoEntrega?: string
  cargo?: string
}

function dataCriado(r: RegistroResposta): Date | null {
  const raw = (r.criado_em as string) || (r.created as string) || ''
  if (!raw) return null
  const d = new Date(raw)
  return isNaN(d.getTime()) ? null : d
}

export function filtrarRespostas(
  respostas: RegistroResposta[],
  f: FiltroPainel,
): RegistroResposta[] {
  const inicio: Date | null = (() => {
    if (f.periodo === 'historico') return null
    if (f.periodo === 'personalizado') return f.de ? new Date(`${f.de}T00:00:00`) : null
    if (!f.referencia) return null
    const [y, m] = f.referencia.split('-').map(Number)
    if (f.periodo === 'mes') return new Date(y, m - 1, 1)
    if (f.periodo === 'trimestre') {
      const trimestre = Math.floor((m - 1) / 3) // 0..3 dentro do ano da referência
      return new Date(y, trimestre * 3, 1)
    }
    return new Date(y, 0, 1)
  })()
  const fim: Date | null = (() => {
    if (f.periodo === 'historico') return null
    if (f.periodo === 'personalizado') return f.ate ? new Date(`${f.ate}T23:59:59`) : null
    if (!f.referencia) return null
    const [y, m] = f.referencia.split('-').map(Number)
    if (f.periodo === 'mes') return new Date(y, m, 0, 23, 59, 59)
    if (f.periodo === 'trimestre') {
      const trimestre = Math.floor((m - 1) / 3)
      return new Date(y, trimestre * 3 + 3, 0, 23, 59, 59)
    }
    return new Date(y, 11, 31, 23, 59, 59)
  })()

  return respostas.filter((r) => {
    const d = dataCriado(r)
    if (inicio && (!d || d < inicio)) return false
    if (fim && (!d || d > fim)) return false
    if (f.empresa && (r.empresa || '') !== f.empresa) return false
    if (f.projeto && (r.chave_projeto || '') !== f.projeto) return false
    if (f.tipoEntrega && (r.tipo_entrega || '') !== f.tipoEntrega) return false
    if (f.cargo && (r.cargo || '') !== f.cargo) return false
    return true
  })
}

// ---------- agregações do painel ----------

export interface PontoTempo {
  periodo: string // 'YYYY-MM'
  rotulo: string
  mediaGeral: number | null
  indiceRecomendacao: number | null
}

export function evolucaoTemporal(respostas: RegistroResposta[]): PontoTempo[] {
  const grupos = new Map<string, RegistroResposta[]>()
  for (const r of respostas) {
    const d = dataCriado(r)
    if (!d) continue
    const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    const arr = grupos.get(k) || []
    arr.push(r)
    grupos.set(k, arr)
  }
  return Array.from(grupos.keys())
    .sort()
    .map((k) => {
      const [y, m] = k.split('-').map(Number)
      const arr = grupos.get(k)!
      return {
        periodo: k,
        rotulo: `${String(m).padStart(2, '0')}/${y}`,
        mediaGeral: mediaValores(arr.map((r) => r['nota_geral'] as Nota)),
        indiceRecomendacao: indiceRecomendacao(arr.map((r) => r['nota_recomendacao'] as Nota)),
      }
    })
}

export function distribuicaoNotas(
  respostas: RegistroResposta[],
  campo: string,
): { nota: string; qtd: number }[] {
  const contagem = new Array(11).fill(0)
  let total = 0
  for (const r of respostas) {
    const v = r[campo] as Nota
    if (notaValida(v)) {
      contagem[v]++
      total++
    }
  }
  return contagem.map((qtd, nota) => ({ nota: String(nota), qtd }))
}

export function comparacaoTipoEntrega(
  respostas: RegistroResposta[],
): { tipo: string; mediaGeral: number | null; indice: number | null; qtd: number }[] {
  const grupos = new Map<string, RegistroResposta[]>()
  for (const r of respostas) {
    const t = (r['tipo_entrega'] || '').trim()
    if (!t) continue
    const arr = grupos.get(t) || []
    arr.push(r)
    grupos.set(t, arr)
  }
  return Array.from(grupos.entries()).map(([tipo, arr]) => ({
    tipo,
    mediaGeral: mediaValores(arr.map((r) => r['nota_geral'] as Nota)),
    indice: indiceRecomendacao(arr.map((r) => r['nota_recomendacao'] as Nota)),
    qtd: arr.length,
  }))
}

export function contagemFatores(
  respostas: RegistroResposta[],
): { fator: string; rotulo: string; citacoes: number; top3: number }[] {
  const mapa = new Map<string, { citacoes: number; top3: number }>()
  const garantir = (id: string) => {
    if (!mapa.has(id)) mapa.set(id, { citacoes: 0, top3: 0 })
    return mapa.get(id)!
  }
  for (const r of respostas) {
    const lista = Array.isArray(r['fatores_decisao']) ? (r['fatores_decisao'] as string[]) : []
    for (const id of lista) garantir(id).citacoes++
    const primeiro = (r['fator_primeiro'] || '') as string
    if (primeiro) garantir(primeiro).top3++
    const segundo = (r['fator_segundo'] || '') as string
    if (segundo) garantir(segundo).top3++
    const terceiro = (r['fator_terceiro'] || '') as string
    if (terceiro) garantir(terceiro).top3++
  }
  return FATORES_DECISAO.filter((f) => mapa.has(f.id)).map((f) => ({
    fator: f.id,
    rotulo: f.rotulo,
    ...(mapa.get(f.id) as { citacoes: number; top3: number }),
  }))
}

export function origemContato(respostas: RegistroResposta[]): { origem: string; qtd: number }[] {
  const mapa = new Map<string, number>()
  for (const r of respostas) {
    const o = (r['origem_contato'] || '').trim()
    if (!o) continue
    mapa.set(o, (mapa.get(o) || 0) + 1)
  }
  return Array.from(mapa.entries())
    .map(([origem, qtd]) => ({ origem, qtd }))
    .sort((a, b) => b.qtd - a.qtd)
}

export function recomendacaoPorFator(
  respostas: RegistroResposta[],
): { fator: string; rotulo: string; media: number | null; qtd: number }[] {
  return contagemFatores(respostas)
    .map((c) => {
      const arr = respostas.filter((r) =>
        Array.isArray(r['fatores_decisao'])
          ? (r['fatores_decisao'] as string[]).includes(c.fator)
          : false,
      )
      return {
        fator: c.fator,
        rotulo: c.rotulo,
        media: mediaValores(arr.map((r) => r['nota_recomendacao'] as Nota)),
        qtd: arr.length,
      }
    })
    .filter((x) => x.qtd > 0)
    .sort((a, b) => (b.media ?? -1) - (a.media ?? -1))
}

// ---------- por projeto ----------

export interface LinhaProjeto {
  chave: string
  projeto: string
  empresa: string
  periodo: string
  respondentes: number
  mediaGeral: number | null
  indiceRecomendacao: number | null
  amplitude: number | null
  divergencia: boolean
  umRespondente: boolean
  possivelDuplicidade: boolean
}

export function porProjeto(respostas: RegistroResposta[]): LinhaProjeto[] {
  const grupos = new Map<string, RegistroResposta[]>()
  for (const r of respostas) {
    const k = r['chave_projeto'] || ''
    if (!k) continue
    const arr = grupos.get(k) || []
    arr.push(r)
    grupos.set(k, arr)
  }
  const linhas: LinhaProjeto[] = []
  for (const [chave, arr] of grupos.entries()) {
    const nomes = arr.map((r) => (r['nome_respondente'] || '').trim().toLowerCase())
    const contagem = new Map<string, number>()
    for (const n of nomes) if (n) contagem.set(n, (contagem.get(n) || 0) + 1)
    const possivelDuplicidade = Array.from(contagem.values()).some((c) => c > 1)
    const notasGerais = arr.map((r) => r['nota_geral'] as Nota)
    const validas = notasGerais.filter(notaValida)
    const amplitude =
      validas.length >= 2
        ? Math.round((Math.max(...validas) - Math.min(...validas)) * 100) / 100
        : null
    linhas.push({
      chave,
      projeto: arr[0]?.['tema_projeto'] || arr[0]?.['id_projeto'] || chave,
      empresa: arr[0]?.['empresa'] || '',
      periodo: arr[0]?.['mes_ano_entrega'] || '',
      respondentes: arr.length,
      mediaGeral: mediaValores(notasGerais),
      indiceRecomendacao: indiceRecomendacao(arr.map((r) => r['nota_recomendacao'] as Nota)),
      amplitude,
      divergencia: amplitude !== null && amplitude > 3,
      umRespondente: arr.length === 1,
      possivelDuplicidade,
    })
  }
  return linhas.sort((a, b) => b.respondentes - a.respondentes)
}

// ---------- verbatins ----------

export interface Verbatim {
  id: string
  empresa: string
  cargo: string
  periodo: string
  nome: string
  projeto: string
  notaRecomendacao: number | null
  motivoNota: string
  funcionou: string
  corrigir: string
  mudanca: string
  pesariaHoje: string
  proximoDesafio: string
  tipoEntrega: string
  mesAno: string
}

export function extrairVerbatins(respostas: RegistroResposta[]): Verbatim[] {
  return respostas.map((r) => ({
    id: r.id,
    empresa: (r['empresa'] as string) || '',
    cargo: (r['cargo'] as string) || '',
    periodo: ((r['criado_em'] || r['created']) as string) || '',
    nome: (r['nome_respondente'] as string) || '',
    projeto: (r['tema_projeto'] as string) || '',
    notaRecomendacao: notaValida(r['nota_recomendacao'])
      ? (r['nota_recomendacao'] as number)
      : null,
    motivoNota: (r['motivo_nota'] as string) || '',
    funcionou: (r['aberta_funcionou'] as string) || '',
    corrigir: (r['aberta_corrigir'] as string) || '',
    mudanca: (r['aberta_mudanca_observada'] as string) || '',
    pesariaHoje: (r['o_que_pesaria_hoje'] as string) || '',
    proximoDesafio: (r['proximo_desafio'] as string) || '',
    tipoEntrega: (r['tipo_entrega'] as string) || '',
    mesAno: (r['mes_ano_entrega'] as string) || '',
  }))
}

// ---------- alertas ----------

export interface Alerta {
  id: string
  empresa: string
  projeto: string
  nome: string
  data: string
  diasDecorridos: number
  notaRecomendacao: number | null
  notaGeral: number | null
}

export function alertas(respostas: RegistroResposta[]): Alerta[] {
  const agora = new Date()
  return respostas
    .filter((r) => {
      const rec = r['nota_recomendacao'] as Nota
      const geral = r['nota_geral'] as Nota
      return (notaValida(rec) && rec <= 6) || (notaValida(geral) && geral < 7)
    })
    .map((r) => {
      const d = dataCriado(r)
      const dias = d ? Math.floor((agora.getTime() - d.getTime()) / 86400000) : 0
      return {
        id: r.id,
        empresa: (r['empresa'] as string) || '',
        projeto: (r['tema_projeto'] as string) || '',
        nome: (r['nome_respondente'] as string) || '',
        data: d ? d.toLocaleDateString('pt-BR') : '',
        diasDecorridos: dias,
        notaRecomendacao: notaValida(r['nota_recomendacao'])
          ? (r['nota_recomendacao'] as number)
          : null,
        notaGeral: notaValida(r['nota_geral']) ? (r['nota_geral'] as number) : null,
      }
    })
    .sort((a, b) => b.diasDecorridos - a.diasDecorridos)
}

export function projetosUmRespondente(linhas: LinhaProjeto[]): LinhaProjeto[] {
  return linhas.filter((l) => l.umRespondente)
}
