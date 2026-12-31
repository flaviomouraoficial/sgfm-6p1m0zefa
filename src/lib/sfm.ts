// SFM | Gestão do Programa Parceiro Consultivo
// Motor de negócio: regras, ofertas, níveis, máquina de estados da
// solicitação de venda e cálculo de comissão em centavos.
// Nenhum cálculo depende do DOM; tudo aqui é puro.

export const SFM_NIVEL = ['Afiliado', 'Parceiro', 'Parceiro de Negócios'] as const
export type SfmNivel = (typeof SFM_NIVEL)[number]

export const SFM_TIPOS_OFERTA = ['Curso online', 'Mentoria', 'Diagnóstico', 'In company'] as const
export type SfmTipoOferta = (typeof SFM_TIPOS_OFERTA)[number]

export const SFM_STATUS_PARCEIRO = ['Pendente', 'Ativo', 'Suspenso', 'Desligado'] as const
export type SfmStatusParceiro = (typeof SFM_STATUS_PARCEIRO)[number]

// Estados de venda com efeito de comissão: só Confirmada gera comissão.
export const SFM_STATUS_VENDA = ['Confirmada', 'Cancelada', 'Reembolsada'] as const
export type SfmStatusVenda = (typeof SFM_STATUS_VENDA)[number]

export const SFM_STATUS_COMISSAO = ['Em carência', 'Liberada', 'Paga', 'Cancelada'] as const
export type SfmStatusComissao = (typeof SFM_STATUS_COMISSAO)[number]

export const SFM_FORMAS = ['Pix', 'Boleto', 'Cartão', 'Parcelado'] as const

// Máquina de estados da solicitação de venda
export const SFM_SITUACOES = [
  'Enviada',
  'Em análise',
  'Link de pagamento enviado',
  'Pagamento informado',
  'Recebido',
  'Recusada',
  'Cancelada',
] as const
export type SfmSituacao = (typeof SFM_SITUACOES)[number]

export const SFM_ORDEM_ESTADOS: SfmSituacao[] = [
  'Enviada',
  'Em análise',
  'Link de pagamento enviado',
  'Pagamento informado',
  'Recebido',
  'Recusada',
  'Cancelada',
]

export const SFM_ABA_VAZIA = 'Nenhuma solicitação nesta situação.'
export const SFM_FILA_AGIR = 'Pagamentos informados aguardando conferência'
export const SFM_AVISO_RECEBIMENTO =
  'A venda só é efetivada após o recebimento confirmado pelo admin. A comissão passa a contar a partir dessa confirmação.'

export const SFM_POSICAO_ESCADA = ['oferta de entrada', 'principal', 'upsell', 'downsell'] as const
export type SfmPosicaoEscada = (typeof SFM_POSICAO_ESCADA)[number]

export const SFM_CORES = {
  navy: '#0f2740',
  gold: '#b08d4f',
  green: '#1f7a4d',
  red: '#b3261e',
  amber: '#b45309',
}

// Regras editáveis com valores padrão do programa. Taxa de processamento
// fica em 0: o gestor ainda vai informar o percentual e a parte fixa do
// gateway, e o regulamento será atualizado quando ele informar.
export function sfmRegrasPadrao(): SfmRegras {
  return {
    servicos: {
      Afiliado: { pct: 8, tetoCents: 150000 },
      Parceiro: { pct: 10, tetoCents: 200000 },
      'Parceiro de Negócios': { pct: 12, tetoCents: 250000 },
    },
    cursos: {
      Afiliado: 40,
      Parceiro: 45,
      'Parceiro de Negócios': 50,
    },
    rastreioDias: 180,
    carenciaServicosDias: 30,
    saqueMinCents: 50000,
    inatividadeDias: 120,
    avisoPrevioDias: 30,
    taxaPct: 0,
    taxaFixaCents: 0,
  }
}

export interface SfmRegras {
  servicos: Record<SfmNivel, { pct: number; tetoCents: number }>
  cursos: Record<SfmNivel, number>
  rastreioDias: number
  carenciaServicosDias: number
  saqueMinCents: number
  inatividadeDias: number
  avisoPrevioDias: number
  taxaPct: number
  taxaFixaCents: number
}

export interface SfmOfertaFicha {
  nomeComercial: string
  paginaUrl: string
  promessa: string
  paraQuem: string
  paraQuemNao: string
  incluido: string[]
  naoIncluido: string[]
  formatoEntrega: string
  cargaHoraria: string
  numeroEncontros: string
  periodicidade: string
  preRequisitos: string
  investimentoTabela: string
  formasPagamento: string
  maxParcelas: string
  descontoAvista: string
  garantiaDias: string
  regrasReembolso: string
  posicaoEscada: string
  falaOficial: string
  pontosAtencao: string
}

export function sfmFichaPadrao(): SfmOfertaFicha {
  return {
    nomeComercial: '',
    paginaUrl: '',
    promessa: '',
    paraQuem: '',
    paraQuemNao: '',
    incluido: [],
    naoIncluido: [],
    formatoEntrega: '',
    cargaHoraria: '',
    numeroEncontros: '',
    periodicidade: '',
    preRequisitos: '',
    investimentoTabela: '',
    formasPagamento: '',
    maxParcelas: '',
    descontoAvista: '',
    garantiaDias: '',
    regrasReembolso: '',
    posicaoEscada: '',
    falaOficial: '',
    pontosAtencao: '',
  }
}

export interface SfmOferta {
  id: string
  nome: string
  tipo: SfmTipoOferta
  precoCents: number
  aceita: boolean
  niveisAutorizados: SfmNivel[]
  carenciaDias: number
  ficha: SfmOfertaFicha
  created?: string
}

export interface SfmParceiro {
  id: string
  userId?: string
  nome: string
  email: string
  telefone: string
  tipoPessoa: string
  doc: string
  nivel: SfmNivel
  status: SfmStatusParceiro
  entrada: string
  codigo: string
  pix: string
  banco: string
  obs: string
  historico: SfmHistoricoItem[]
}

export interface SfmHistoricoItem {
  data: string
  acao: string
  motivo?: string
  autor?: string
}

export interface SfmLink {
  id: string
  parceiroId: string
  ofertaId: string
  url: string
  cupom: string
  data: string
  revogado: boolean
}

export interface SfmSolicitacao {
  id?: string
  userId?: string
  parceiroId: string
  ofertaId: string
  situacao: SfmSituacao
  dataPrevista: string
  valorCents: number
  forma: string
  parcelas: string
  compradorNome: string
  compradorEmail: string
  compradorTelefone: string
  compradorDoc: string
  empresa: string
  observacoes: string
  linkPagamento?: string
  valorCobradoCents?: number
  formaLink?: string
  dataEnvioLink?: string
  validadeLink?: string
  pagamento?: {
    data: string
    valorCents: number
    forma: string
    comprovante: string
  }
  recusa?: { motivo: string; data: string }
  cancelamento?: { motivo: string; data: string }
  vendaId?: string
  comissaoId?: string
  timeline: Record<string, { data: string; autor: string }>
  historico: SfmHistoricoItem[]
  created?: string
}

export interface SfmVenda {
  id: string
  data: string
  parceiroId: string | null
  ofertaId: string
  valorCents: number
  forma: string
  status: SfmStatusVenda
  obs: string
  linkId: string | null
  origem: 'manual' | 'solicitacao'
  solicitacaoId?: string
  recebimento?: string
}

export interface SfmComissao {
  id: string
  vendaId: string
  parceiroId: string
  ofertaId: string
  comissaoCents: number
  baseCents: number
  pct: number
  tetoAplicado: boolean
  status: SfmStatusComissao
  dataLiberacao: string
  dataPagamento: string | null
  loteId: string | null
  ajustado: boolean
  ajusteJustificativa?: string
}

export interface SfmLote {
  id: string
  numero: number
  data: string
  parceiroId: string
  qtd: number
  valorCents: number
  forma: string
  comprovante: string
  status: 'Aberto' | 'Pago'
  comissaoIds: string[]
  dataPagamento: string | null
  historico: SfmHistoricoItem[]
}

export interface SfmExtratoItem {
  id: string
  parceiroId: string
  data: string
  descricao: string
  valorCents: number
  saldoCents: number
  tipo: 'comissao' | 'estorno' | 'pagamento'
  refId?: string
}

export interface SfmAjuste {
  comissao: string
  de: number
  para: number
  quem: string
  quando: string
  motivo: string
}

export interface SfmEstado {
  regras: SfmRegras
  ofertas: SfmOferta[]
  parceiros: SfmParceiro[]
  links: SfmLink[]
  solicitacoes: SfmSolicitacao[]
  vendas: SfmVenda[]
  comissoes: SfmComissao[]
  lotes: SfmLote[]
  extrato: SfmExtratoItem[]
  ajustes: SfmAjuste[]
}

export function sfmEstadoInicial(): SfmEstado {
  return {
    regras: sfmRegrasPadrao(),
    ofertas: sfmOfertasExemplo(),
    parceiros: [],
    links: [],
    solicitacoes: [],
    vendas: [],
    comissoes: [],
    lotes: [],
    extrato: [],
    ajustes: [],
  }
}

// Ofertas de exemplo, migradas do material de referência para os quatro
// tipos novos: "curso gravado" vira Curso online; Diagnóstico entra como
// exemplo novo; In company nunca é vendida, só indicação qualificada.
export function sfmOfertasExemplo(): SfmOferta[] {
  return [
    {
      id: 'sfm-of-curso',
      nome: 'Curso Formação Online',
      tipo: 'Curso online',
      precoCents: 150000,
      aceita: true,
      niveisAutorizados: ['Afiliado', 'Parceiro', 'Parceiro de Negócios'],
      carenciaDias: 0,
      ficha: {
        ...sfmFichaPadrao(),
        nomeComercial: 'Curso Formação Online',
        promessa:
          'Formação completa em gestão para o dono do negócio sair da operação e voltar a liderar.',
        paraQuem: 'Donos e gestores que querem estruturar a gestão da empresa.',
        paraQuemNao: 'Quem procura solução pronta sem participação nas aulas.',
        incluido: [
          'Aulas gravadas liberadas no ritmo do aluno',
          'Material de apoio em PDF',
          'Certificado de conclusão',
        ],
        naoIncluido: ['Acompanhamento individual', 'Consultoria sob medida'],
        formatoEntrega: 'Online, aulas gravadas',
        cargaHoraria: '24 horas',
        numeroEncontros: '12 aulas',
        periodicidade: 'Livre, no ritmo do aluno',
        investimentoTabela: 'R$ 1.500,00',
        formasPagamento: 'Pix e cartão',
        maxParcelas: 'Até 12x',
        descontoAvista: '5% no Pix',
        garantiaDias: '7 dias',
        regrasReembolso: 'Reembolso integral até 7 dias após a compra.',
        posicaoEscada: 'oferta de entrada',
        falaOficial:
          'É uma formação em gestão para você estruturar sua empresa com conteúdo direto ao ponto, no seu ritmo.',
        pontosAtencao:
          'Não prometer resultados garantidos e não oferecer desconto fora da página de vendas.',
      },
    },
    {
      id: 'sfm-of-diagnostico',
      nome: 'Diagnóstico de Gestão',
      tipo: 'Diagnóstico',
      precoCents: 99000,
      aceita: true,
      niveisAutorizados: ['Parceiro', 'Parceiro de Negócios'],
      carenciaDias: 30,
      ficha: {
        ...sfmFichaPadrao(),
        nomeComercial: 'Diagnóstico de Gestão',
        promessa:
          'Mapear em uma reunião os gargalos reais da operação e apontar o caminho de correção.',
        paraQuem: 'Empresas travadas que precisam de um raio-x rápido da gestão.',
        paraQuemNao: 'Quem já sabe o problema e só quer execução.',
        incluido: [
          'Questionário estruturado',
          'Reunião de devolutiva de 1 hora',
          'Relatório com prioridades',
        ],
        naoIncluido: ['Plano de ação detalhado', 'Acompanhamento pós-diagnóstico'],
        formatoEntrega: 'Online, ao vivo',
        cargaHoraria: '1 reunião',
        numeroEncontros: '1 encontro',
        periodicidade: 'Única',
        investimentoTabela: 'R$ 990,00',
        formasPagamento: 'Pix',
        maxParcelas: 'À vista',
        descontoAvista: 'Não há, já é à vista',
        garantiaDias: 'Sem garantia, produto de diagnostico pontual',
        regrasReembolso: 'Sem reembolso após a reunião de devolutiva.',
        posicaoEscada: 'principal',
        falaOficial:
          'Um raio-x da sua gestão com devolutiva ao vivo e prioridades claras de correção.',
        pontosAtencao:
          'Não entrar em detalhes da metodologia e não prometer aumento de faturamento.',
      },
    },
    {
      id: 'sfm-of-mentoria',
      nome: 'Mentoria Individual',
      tipo: 'Mentoria',
      precoCents: 1200000,
      aceita: true,
      niveisAutorizados: ['Parceiro', 'Parceiro de Negócios'],
      carenciaDias: 30,
      ficha: {
        ...sfmFichaPadrao(),
        nomeComercial: 'Mentoria Individual',
        promessa:
          'Acompanhamento individual para o dono implantar a gestão com suporte direto do consultor.',
        paraQuem: 'Donos de empresa que querem implantação guiada.',
        paraQuemNao: 'Quem só quer curso, sem acompanhamento.',
        incluido: [
          'Encontros individuais',
          'Plano de ação personalizado',
          'Suporte pelo WhatsApp entre encontros',
        ],
        naoIncluido: ['Execução das tarefas pela equipe do consultor'],
        formatoEntrega: 'Online, ao vivo',
        cargaHoraria: '6 encontros de 1h30',
        numeroEncontros: '6 encontros',
        periodicidade: 'Quinzenal',
        investimentoTabela: 'R$ 12.000,00',
        formasPagamento: 'Pix e cartão',
        maxParcelas: 'Até 12x',
        descontoAvista: '10% no Pix',
        garantiaDias: '7 dias',
        regrasReembolso: 'Reembolso integral até 7 dias antes do segundo encontro.',
        posicaoEscada: 'upsell',
        falaOficial:
          'Acompanhamento individual com plano de ação e suporte entre encontros para implantar de fato.',
        pontosAtencao: 'Não negociar valores fora da tabela e não prometer prazo de resultado.',
      },
    },
    {
      id: 'sfm-of-incompany',
      nome: 'Programa In Company',
      tipo: 'In company',
      precoCents: 3000000,
      aceita: false,
      niveisAutorizados: [],
      carenciaDias: 30,
      ficha: {
        ...sfmFichaPadrao(),
        nomeComercial: 'Programa In Company',
        promessa:
          'Programa desenhado sob medida para a equipe da empresa, dentro do dia a dia do negócio.',
        paraQuem: 'Empresas com equipe para desenvolver internamente.',
        paraQuemNao: 'Pessoas físicas.',
        incluido: [
          'Diagnóstico inicial',
          'Programa desenhado sob medida',
          'Encontros presenciais ou online',
        ],
        naoIncluido: ['Venda pelo parceiro: apenas indicação qualificada'],
        formatoEntrega: 'Presencial ou online, sob medida',
        cargaHoraria: 'Sob medida',
        numeroEncontros: 'Sob medida',
        periodicidade: 'Sob medida',
        investimentoTabela: 'Orçamento próprio por projeto',
        formasPagamento: 'A combinar por projeto',
        maxParcelas: 'A combinar',
        descontoAvista: 'A combinar',
        garantiaDias: 'A combinar no contrato',
        regrasReembolso: 'Regras de cancelamento do contrato',
        posicaoEscada: 'upsell',
        falaOficial:
          'Posso conectar você com a equipe que desenha programas in company sob medida para a sua empresa.',
        pontosAtencao:
          'O parceiro nunca vende in company em nenhum nível, só faz indicação qualificada e a diretoria comercial conduz a negociação.',
      },
    },
  ]
}

/* ---------- Datas e moeda ---------- */

export function sfmHoje(): string {
  return sfmIsoDate(new Date())
}

export function sfmIsoDate(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${dd}`
}

export function sfmParseISO(s?: string | null): Date | null {
  if (!s) return null
  const [y, m, d] = s.split('-').map(Number)
  if (!y || !m || !d) return null
  return new Date(y, m - 1, d)
}

export function sfmAddDias(iso: string, dias: number): string {
  const d = sfmParseISO(iso)
  if (!d) return iso
  d.setDate(d.getDate() + Number(dias || 0))
  return sfmIsoDate(d)
}

export function sfmDiasEntre(isoA: string, isoB: string): number {
  const a = sfmParseISO(isoA)
  const b = sfmParseISO(isoB)
  if (!a || !b) return 0
  return Math.round((b.getTime() - a.getTime()) / 86400000)
}

export function sfmFmtData(iso?: string | null): string {
  if (!iso) return '-'
  const [y, m, d] = iso.split('-')
  if (!d) return iso
  return `${d}/${m}/${y}`
}

export function sfmAgora(): string {
  const d = new Date()
  return sfmIsoDate(d) + ' ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
}

export function sfmCentavos(reais: number): number {
  return Math.round(Number(reais || 0) * 100)
}

export function sfmFmtBRL(cents: number): string {
  const v = (Number(cents) || 0) / 100
  return 'R$ ' + v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

export function sfmFmtPct(v: number): string {
  return Number(v || 0).toLocaleString('pt-BR', { maximumFractionDigits: 2 }) + '%'
}

export function sfmUid(prefixo: string): string {
  return prefixo + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7)
}

/* ---------- Cálculo de comissão (centavos) ---------- */

export interface SfmCalculo {
  valorCents: number
  taxaCents: number
  baseCents: number
  nivel: SfmNivel
  pct: number
  comissaoCents: number
  teto: number
  tetoAplicado: boolean
}

export function sfmPctParaOferta(regras: SfmRegras, oferta: SfmOferta, nivel: SfmNivel): number {
  if (!oferta.aceita || !oferta.niveisAutorizados.includes(nivel)) return 0
  if (oferta.tipo === 'Curso online') return Number(regras.cursos[nivel] || 0)
  return Number(regras.servicos[nivel]?.pct || 0)
}

export function sfmTetoParaOferta(regras: SfmRegras, oferta: SfmOferta, nivel: SfmNivel): number {
  if (oferta.tipo === 'Curso online') return 0
  const base = regras.servicos[nivel]?.tetoCents || 0
  // A oferta pode ter teto próprio; 0 significa usar o teto do nível.
  const proprio = Number(oferta.ficha?.tetoProprioCents || 0)
  return proprio > 0 ? proprio : base
}

// A ficha carrega teto próprio opcional, fora do espelho da página de vendas.
export interface SfmFichaExtra {
  tetoProprioCents?: number
}

export function sfmCalcularVenda(args: {
  regras: SfmRegras
  oferta: SfmOferta
  parceiro?: SfmParceiro | null
  valorCents: number
}): SfmCalculo {
  const nivel = (args.parceiro?.nivel || 'Afiliado') as SfmNivel
  const taxaCents = Math.round(
    args.valorCents * (args.regras.taxaPct / 100) + (args.regras.taxaFixaCents || 0),
  )
  const baseCents = args.valorCents - taxaCents
  const pct = sfmPctParaOferta(args.regras, args.oferta, nivel)
  let comissaoCents = Math.round(baseCents * (pct / 100))
  const teto = sfmTetoParaOferta(args.regras, args.oferta, nivel)
  let tetoAplicado = false
  if (args.oferta.tipo !== 'Curso online' && teto > 0 && comissaoCents > teto) {
    comissaoCents = teto
    tetoAplicado = true
  }
  if (!args.oferta.aceita || !args.oferta.niveisAutorizados.includes(nivel)) comissaoCents = 0
  return {
    valorCents: args.valorCents,
    taxaCents,
    baseCents,
    nivel,
    pct,
    comissaoCents,
    teto,
    tetoAplicado,
  }
}

/* ---------- Escopo por nível e bloqueios ---------- */

export const SFM_ESCOPO_NIVEL: Record<
  SfmNivel,
  { vende: SfmTipoOferta[]; indica: SfmTipoOferta[] }
> = {
  Afiliado: {
    vende: ['Curso online'],
    indica: ['Mentoria', 'Diagnóstico', 'In company'],
  },
  Parceiro: {
    vende: ['Curso online', 'Diagnóstico', 'Mentoria'],
    indica: ['Mentoria', 'Diagnóstico', 'In company'],
  },
  'Parceiro de Negócios': {
    vende: ['Curso online', 'Diagnóstico', 'Mentoria'],
    indica: ['In company'],
  },
}

export function sfmPodeVender(oferta: SfmOferta, nivel: SfmNivel): boolean {
  if (!oferta.aceita) return false
  if (!oferta.niveisAutorizados.includes(nivel)) return false
  return SFM_ESCOPO_NIVEL[nivel].vende.includes(oferta.tipo)
}

export function sfmPodeIndicar(oferta: SfmOferta, nivel: SfmNivel): boolean {
  if (!oferta.aceita) return false
  if (!oferta.niveisAutorizados.includes(nivel)) return false
  return SFM_ESCOPO_NIVEL[nivel].indica.includes(oferta.tipo)
}

export function sfmMotivoBloqueio(oferta: SfmOferta, nivel: SfmNivel): string | null {
  if (!oferta.aceita) return 'Esta oferta não aceita programa de parceria.'
  if (!oferta.niveisAutorizados.includes(nivel)) return `Esta oferta não autoriza o nível ${nivel}.`
  if (!SFM_ESCOPO_NIVEL[nivel].vende.includes(oferta.tipo)) {
    if (oferta.tipo === 'In company')
      return 'In company nunca é vendida pelo parceiro em nenhum nível, apenas indicação qualificada.'
    return `O nível ${nivel} não comercializa ${oferta.tipo}, apenas indica.`
  }
  return null
}

/* ---------- Regulamento exibido ao parceiro ---------- */

export function sfmRegulamento(regras: SfmRegras): string[] {
  const taxaTxt =
    regras.taxaPct > 0
      ? `A taxa de processamento atual é de ${sfmFmtPct(regras.taxaPct)}`
      : 'A taxa de processamento ainda não foi informada pela gestão'
  return [
    'A venda do parceiro só é efetivada após o recebimento confirmado pelo admin. A comissão passa a contar a partir dessa confirmação.',
    'A comissão em serviços conta a partir do recebimento e passa por carência antes da liberação.',
    'O Kit de Condução é liberado somente após a venda confirmada, isto é, após o clique em Recebido pelo admin.',
    'In company nunca é vendida pelo parceiro em nenhum nível, apenas indicação qualificada.',
    taxaTxt + '. Quando informada, ela é descontada do valor bruto antes de aplicar a comissão.',
  ]
}

/* ---------- Resumo copiável da oferta ---------- */

export function sfmResumoOferta(oferta: SfmOferta): string {
  const f = oferta.ficha
  const linhas: string[] = []
  linhas.push('Oferta: ' + (f.nomeComercial || oferta.nome))
  if (f.promessa) linhas.push('Promessa: ' + f.promessa)
  if (f.incluido?.length) linhas.push('O que está incluído: ' + f.incluido.join('; '))
  if (f.investimentoTabela) linhas.push('Investimento: ' + f.investimentoTabela)
  if (f.formasPagamento) linhas.push('Formas de pagamento: ' + f.formasPagamento)
  if (f.garantiaDias) linhas.push('Garantia: ' + f.garantiaDias)
  if (f.pontosAtencao) linhas.push('Atenção: ' + f.pontosAtencao)
  linhas.push(
    'As condições devem ser reproduzidas exatamente como descritas na página de vendas, sem criar condição própria.',
  )
  return linhas.join('\n')
}

/* ---------- Coleções do PocketBase ---------- */

export const SFM_COLECOES = {
  regras: 'v1_sfm_regras',
  ofertas: 'v1_sfm_ofertas',
  parceiros: 'v1_sfm_parceiros',
  links: 'v1_sfm_links',
  solicitacoes: 'v1_sfm_solicitacoes',
  vendas: 'v1_sfm_vendas',
  comissoes: 'v1_sfm_comissoes',
  lotes: 'v1_sfm_lotes',
  extrato: 'v1_sfm_extrato',
  ajustes: 'v1_sfm_ajustes',
} as const

/* ---------- Escopo por nível em texto ---------- */

export function sfmEscopoTexto(nivel: SfmNivel): string {
  const e = SFM_ESCOPO_NIVEL[nivel]
  const vende = e.vende.join(', ')
  const soIndica = e.indica.filter((t) => !e.vende.includes(t))
  return (
    'Seu nível ' +
    nivel +
    ' comercializa: ' +
    vende +
    '.' +
    (soIndica.length ? ' Apenas indica (sem venda direta): ' + soIndica.join(', ') + '.' : '')
  )
}
