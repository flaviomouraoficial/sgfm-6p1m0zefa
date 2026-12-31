// SFM | Gestão do Programa Parceiro Consultivo
// Máquina de estados e efeitos financeiros: Recebido confirma a venda num
// único passo (venda, comissão em carência, extrato, kit) e o estorno
// reverte comissão conforme o status (zerar em carência ou lançar negativo).
// Nada aqui depende do DOM nem do PocketBase: funções puras.

import type {
  SfmComissao,
  SfmEstado,
  SfmExtratoItem,
  SfmNivel,
  SfmOferta,
  SfmParceiro,
  SfmRegras,
  SfmSituacao,
  SfmSolicitacao,
  SfmVenda,
} from './sfm'
import { sfmAgora, sfmAddDias, sfmCalcularVenda, sfmHoje, sfmRegrasPadrao, sfmUid } from './sfm'

/* ---------- Timeline da solicitação ---------- */

export function sfmTimelineEstado(s: SfmSolicitacao): SfmSituacao | null {
  if (['Recusada', 'Cancelada'].includes(s.situacao)) return s.situacao
  return s.situacao
}

export function sfmAtingidos(s: SfmSolicitacao): SfmSituacao[] {
  const ordem: SfmSituacao[] = [
    'Enviada',
    'Em análise',
    'Link de pagamento enviado',
    'Pagamento informado',
    'Recebido',
  ]
  const idx = ordem.indexOf(s.situacao)
  if (s.situacao === 'Recusada' || s.situacao === 'Cancelada') {
    // Recusada/Cancelada podem ocorrer a partir de Em análise ou Link enviado;
    // mostra até a última etapa alcançada e fecha com o estado final.
    const fim = s.situacao
    const ate = s.linkPagamento
      ? 2
      : s.situacao === 'Recusada' || s.situacao === 'Cancelada'
        ? Math.max(1, s.pagamento ? 3 : 1)
        : 1
    return ordem.slice(0, Math.max(1, ate)).concat(fim)
  }
  if (idx < 0) return ['Enviada']
  return ordem.slice(0, idx + 1)
}

/* ---------- Faixa do próximo passo (área do parceiro) ---------- */

export function sfmProximoPasso(s: SfmSolicitacao): string {
  switch (s.situacao) {
    case 'Enviada':
      return 'Pedido enviado. Aguardando análise da equipe.'
    case 'Em análise':
      return 'Pedido em análise pela equipe.'
    case 'Link de pagamento enviado': {
      const val = s.validadeLink ? 'com validade até ' + sfmFmtDataBr(s.validadeLink) : ''
      return 'Link de pagamento enviado em ' + sfmFmtDataBr(s.dataEnvioLink) + ' ' + val
    }
    case 'Pagamento informado':
      return (
        'Pagamento informado em ' + sfmFmtDataBr(s.pagamento?.data) + ', aguardando conferência.'
      )
    case 'Recebido':
      return 'Recebido em ' + sfmFmtDataBr(s.timeline?.Recebido?.data) + '.'
    case 'Recusada':
      return 'Pedido recusado' + (s.recusa?.motivo ? ': ' + s.recusa.motivo : '.')
    case 'Cancelada':
      return 'Pedido cancelado' + (s.cancelamento?.motivo ? ': ' + s.cancelamento.motivo : '.')
    default:
      return ''
  }
}

function sfmFmtDataBr(iso?: string): string {
  if (!iso) return 'data não informada'
  const [y, m, d] = iso.split(' ')[0].split('-')
  if (!d) return iso
  return `${d}/${m}/${y}`
}

/* ---------- Efeito do clique Recebido (um passo só) ---------- */

export function sfmConfirmarRecebimento(args: {
  estado: SfmEstado
  solicitacao: SfmSolicitacao
  autor: string
  dataRecebimento?: string
}): { estado: SfmEstado; solicitacao: SfmSolicitacao; venda: SfmVenda; comissao: SfmComissao } {
  const { estado, solicitacao: s } = args
  if (s.situacao === 'Recebido') {
    throw new Error('Esta solicitação já foi recebida. Não é possível receber duas vezes.')
  }
  const oferta = estado.ofertas.find((o) => o.id === s.ofertaId)
  const parceiro = estado.parceiros.find((p) => p.id === s.parceiroId)
  if (!oferta) throw new Error('Oferta da solicitação não encontrada.')
  if (!parceiro) throw new Error('Parceiro da solicitação não encontrado.')

  const dataReceb = args.dataRecebimento || sfmHoje()
  const valorCents = s.valorCobradoCents || s.valorCents
  const calc = sfmCalcularVenda({ regras: estado.regras, oferta, parceiro, valorCents })
  const dataLiberacao = sfmAddDias(dataReceb, oferta.carenciaDias || 0)
  const agora = sfmAgora()

  const venda: SfmVenda = {
    id: sfmUid('vd'),
    data: dataReceb,
    parceiroId: parceiro.id,
    ofertaId: oferta.id,
    valorCents,
    forma: s.formaLink || s.forma,
    status: 'Confirmada',
    obs: 'Venda criada a partir do recebimento do pedido ' + (s.id || ''),
    linkId: null,
    origem: 'solicitacao',
    solicitacaoId: s.id,
    recebimento: dataReceb,
  }

  const comissao: SfmComissao = {
    id: sfmUid('cm'),
    vendaId: venda.id,
    parceiroId: parceiro.id,
    ofertaId: oferta.id,
    comissaoCents: calc.comissaoCents,
    baseCents: calc.baseCents,
    pct: calc.pct,
    tetoAplicado: calc.tetoAplicado,
    status: 'Em carência',
    dataLiberacao,
    dataPagamento: null,
    loteId: null,
    ajustado: false,
  }

  const extrato: SfmExtratoItem = {
    id: sfmUid('ex'),
    parceiroId: parceiro.id,
    data: agora,
    descricao: 'Comissão gerada: ' + oferta.nome + ' (' + sfmFmtDataBr(dataReceb) + ')',
    valorCents: calc.comissaoCents,
    saldoCents: 0,
    tipo: 'comissao',
    refId: comissao.id,
  }

  const kitLiberado = true
  const novaSolic: SfmSolicitacao = {
    ...s,
    situacao: 'Recebido',
    vendaId: venda.id,
    comissaoId: comissao.id,
    timeline: { ...s.timeline, Recebido: { data: agora, autor: args.autor } },
    historico: [
      {
        data: agora,
        acao: 'Recebimento confirmado',
        motivo:
          'Venda ' +
          venda.id +
          ' confirmada, comissão em carência até ' +
          sfmFmtDataBr(dataLiberacao) +
          ', Kit de Condução liberado.',
        autor: args.autor,
      },
      ...(s.historico || []),
    ],
  }

  const novoEstado: SfmEstado = {
    ...estado,
    vendas: [venda, ...estado.vendas],
    comissoes: [comissao, ...estado.comissoes],
    extrato: [extrato, ...estado.extrato],
  }

  // Saldo acumulado: o extrato guarda o saldo após cada lançamento.
  const saldoAnterior = novoEstado.extrato
    .filter((e) => e.parceiroId === parceiro.id && e.id !== extrato.id)
    .reduce((acc, e) => acc + (e.tipo === 'estorno' ? -e.valorCents : e.valorCents), 0)
  extrato.saldoCents = saldoAnterior + calc.comissaoCents
  void kitLiberado

  return { estado: novoEstado, solicitacao: novaSolic, venda, comissao }
}

/* ---------- Estorno (cancelamento após Recebido) ---------- */

export function sfmEstornarRecebido(args: {
  estado: SfmEstado
  solicitacao: SfmSolicitacao
  motivo: string
  autor: string
}): { estado: SfmEstado; solicitacao: SfmSolicitacao } {
  const { estado } = args
  const s = args.solicitacao
  if (s.situacao !== 'Recebido') throw new Error('Só pedido recebido pode ser estornado.')
  const agora = sfmAgora()
  const novaSolic: SfmSolicitacao = {
    ...s,
    situacao: 'Cancelada',
    cancelamento: { motivo: args.motivo, data: agora },
    timeline: { ...s.timeline, Cancelada: { data: agora, autor: args.autor } },
    historico: [
      {
        data: agora,
        acao: 'Estorno da venda confirmada',
        motivo: args.motivo,
        autor: args.autor,
      },
      ...(s.historico || []),
    ],
  }

  let novoEstado: SfmEstado = { ...estado }
  if (s.vendaId) {
    novoEstado.vendas = estado.vendas.map((v) =>
      v.id === s.vendaId ? { ...v, status: 'Cancelada' as const } : v,
    )
  }
  if (s.comissaoId) {
    const cm = estado.comissoes.find((c) => c.id === s.comissaoId)
    if (cm) {
      const lote = cm.loteId ? estado.lotes.find((l) => l.id === cm.loteId) : null
      const pago = cm.status === 'Paga' || lote?.status === 'Pago'
      if (!pago) {
        // Ainda em carência ou liberada: zera a comissão.
        novoEstado.comissoes = estado.comissoes.map((c) =>
          c.id === cm.id ? { ...c, comissaoCents: 0, status: 'Cancelada' as const } : c,
        )
      } else {
        // Já liberada e paga: lançamento de estorno negativo no extrato.
        const extrato: SfmExtratoItem = {
          id: sfmUid('ex'),
          parceiroId: cm.parceiroId,
          data: agora,
          descricao: 'Estorno de comissão: pedido ' + (s.id || ''),
          valorCents: cm.comissaoCents,
          saldoCents: 0,
          tipo: 'estorno',
          refId: cm.id,
        }
        const saldoAnterior = novoEstado.extrato
          .filter((e) => e.parceiroId === cm.parceiroId && e.id !== extrato.id)
          .reduce((acc, e) => acc + (e.tipo === 'estorno' ? -e.valorCents : e.valorCents), 0)
        extrato.saldoCents = saldoAnterior - cm.comissaoCents
        novoEstado.extrato = [extrato, ...estado.extrato]
        novoEstado.comissoes = estado.comissoes.map((c) =>
          c.id === cm.id ? { ...c, status: 'Cancelada' as const } : c,
        )
      }
    }
  }
  return { estado: novoEstado, solicitacao: novaSolic }
}

/* ---------- Transições simples com histórico ---------- */

export function sfmTransicao(args: {
  solicitacao: SfmSolicitacao
  novaSituacao: SfmSituacao
  autor: string
  acao: string
  motivo?: string
  patch?: Partial<SfmSolicitacao>
}): SfmSolicitacao {
  const s = args.solicitacao
  const agora = sfmAgora()
  return {
    ...s,
    ...args.patch,
    situacao: args.novaSituacao,
    timeline: { ...s.timeline, [args.novaSituacao]: { data: agora, autor: args.autor } },
    historico: [
      {
        data: agora,
        acao: args.acao,
        motivo: args.motivo,
        autor: args.autor,
      },
      ...(s.historico || []),
    ],
  }
}

/* ---------- Duplicidade: mesma oferta/comprador/valor em 30 dias ---------- */

export function sfmDuplicidade(args: {
  solicitacoes: SfmSolicitacao[]
  atual: Pick<SfmSolicitacao, 'id' | 'parceiroId' | 'ofertaId' | 'valorCents'>
  dataPrevista: string
}): SfmSolicitacao | null {
  const janela = new Date(args.dataPrevista)
  janela.setDate(janela.getDate() - 30)
  const limite = janela.toISOString().slice(0, 10)
  return (
    args.solicitacoes.find((s) => {
      if (s.id && s.id === args.atual.id) return false
      if (['Recusada', 'Cancelada'].includes(s.situacao)) return false
      if (s.parceiroId !== args.atual.parceiroId) return false
      if (s.ofertaId !== args.atual.ofertaId) return false
      if (s.valorCents !== args.atual.valorCents) return false
      const ref = s.dataPrevista || (s.created || '').slice(0, 10)
      return ref >= limite
    }) || null
  )
}

/* ---------- Liberação de comissões por carência ---------- */

export function sfmAtualizarCarencias(estado: SfmEstado): SfmEstado {
  const t = sfmHoje()
  let mudou = false
  const comissoes = estado.comissoes.map((c) => {
    if (c.status === 'Em carência' && c.dataLiberacao <= t) {
      mudou = true
      return { ...c, status: 'Liberada' as const }
    }
    return c
  })
  return mudou ? { ...estado, comissoes } : estado
}

/* ---------- Escala de níveis (promoção e rebaixamento) ---------- */

const ESCADA: SfmNivel[] = ['Afiliado', 'Parceiro', 'Parceiro de Negócios']

export function sfmPromover(nivel: SfmNivel): SfmNivel | null {
  const i = ESCADA.indexOf(nivel)
  if (i < 0 || i >= ESCADA.length - 1) return null
  return ESCADA[i + 1]
}

export function sfmRebaixar(nivel: SfmNivel): SfmNivel | null {
  const i = ESCADA.indexOf(nivel)
  if (i <= 0) return null
  return ESCADA[i - 1]
}

export function sfmAutorAtual(): string {
  return 'Gestão'
}

// Parceiro autenticado: nome exibido no histórico das ações dele.
export function sfmAutorParceiro(p?: SfmParceiro | null): string {
  return p ? p.nome : 'Parceiro'
}

export function sfmParceiroVazio(): SfmParceiro {
  return {
    id: '',
    nome: '',
    email: '',
    telefone: '',
    tipoPessoa: 'Física',
    doc: '',
    nivel: 'Afiliado',
    status: 'Pendente',
    entrada: sfmHoje(),
    codigo: '',
    pix: '',
    banco: '',
    obs: '',
    historico: [],
  }
}

// Compat: estado vazio sem ofertas de exemplo (usado ao montar dados novos).
export function sfmEstadoVazio(): SfmEstado {
  return {
    regras: sfmRegrasPadrao() as SfmRegras,
    ofertas: [],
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

// Kit de Condução: marcador gravado na solicitação quando a venda é recebida.
export function sfmKitLiberado(s: SfmSolicitacao): boolean {
  return s.situacao === 'Recebido'
}

/* ---------- Criação de pedido pelo parceiro ---------- */

// Monta a solicitação inicial da máquina de estados: nasce "Enviada", com
// timeline e histórico do envio. Sem venda, comissão ou recebimento: esses
// só existem depois do admin confirmar o Recebido.
export function sfmCriarSolicitacao(args: {
  parceiroId: string
  ofertaId: string
  dataPrevista: string
  valorCents: number
  forma: string
  parcelas?: number
  nomeComprador: string
  emailComprador: string
  telefoneComprador: string
  docComprador?: string
  empresa?: string
  obs?: string
  autor: string
}): SfmSolicitacao {
  const agora = sfmAgora()
  return {
    id: sfmUid('sc'),
    parceiroId: args.parceiroId,
    ofertaId: args.ofertaId,
    situacao: 'Enviada',
    dataPrevista: args.dataPrevista,
    valorCents: args.valorCents,
    forma: args.forma,
    parcelas: args.forma === 'Parcelado' ? String(args.parcelas || 1) : '1',
    compradorNome: args.nomeComprador,
    compradorEmail: args.emailComprador,
    compradorTelefone: args.telefoneComprador,
    compradorDoc: args.docComprador || '',
    empresa: args.empresa || '',
    observacoes: args.obs || '',
    timeline: { Enviada: { data: agora, autor: args.autor } },
    historico: [
      {
        data: agora,
        acao: 'Pedido enviado pelo parceiro',
        motivo: args.obs || undefined,
        autor: args.autor,
      },
    ],
  }
}

// Compat: nome usado pela área do parceiro para o estado inicial vazio.
export const sfmEstadoPadrao = sfmEstadoVazio
