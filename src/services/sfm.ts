// SFM | Persistência no PocketBase — coleções v1_sfm_*.
// Cada seção do programa (regras, ofertas, parceiros, links, solicitações,
// vendas, comissões, lotes, extrato) é um registro JSON em sua coleção.
import pb from '@/lib/pocketbase/client'
import type {
  SfmAjuste,
  SfmComissao,
  SfmEstado,
  SfmExtratoItem,
  SfmLink,
  SfmLote,
  SfmOferta,
  SfmParceiro,
  SfmRegras,
  SfmSolicitacao,
  SfmVenda,
} from '@/lib/sfm'

interface SfmDoc<T> {
  id: string
  dados: T
  atualizado?: string
}

function doc<T>(r: { id: string; dados: T; atualizado?: string }): SfmDoc<T> {
  return r
}

export const sfmRegrasService = {
  async carregar(): Promise<SfmDoc<SfmRegras> | null> {
    const r = await pb.collection('v1_sfm_regras').getList(1, 1)
    if (!r.items.length) return null
    return doc(r.items[0] as unknown as SfmDoc<SfmRegras>)
  },
  async salvar(dados: SfmRegras, id?: string): Promise<SfmDoc<SfmRegras>> {
    if (id) {
      return (await pb
        .collection('v1_sfm_regras')
        .update(id, { dados })) as unknown as SfmDoc<SfmRegras>
    }
    return (await pb.collection('v1_sfm_regras').create({ dados })) as unknown as SfmDoc<SfmRegras>
  },
}

export const sfmOfertasService = {
  async listar(): Promise<SfmDoc<SfmOferta>[]> {
    const r = await pb.collection('v1_sfm_ofertas').getFullList({ sort: 'created' })
    return r.map((x) => doc(x as unknown as SfmDoc<SfmOferta>))
  },
  async salvar(dados: SfmOferta, id?: string): Promise<SfmDoc<SfmOferta>> {
    if (id)
      return (await pb
        .collection('v1_sfm_ofertas')
        .update(id, { dados })) as unknown as SfmDoc<SfmOferta>
    return (await pb.collection('v1_sfm_ofertas').create({ dados })) as unknown as SfmDoc<SfmOferta>
  },
  async excluir(id: string): Promise<void> {
    await pb.collection('v1_sfm_ofertas').delete(id)
  },
}

export const sfmParceirosService = {
  async listar(): Promise<SfmDoc<SfmParceiro>[]> {
    const r = await pb.collection('v1_sfm_parceiros').getFullList({ sort: 'created' })
    return r.map((x) => doc(x as unknown as SfmDoc<SfmParceiro>))
  },
  async salvar(dados: SfmParceiro, id?: string): Promise<SfmDoc<SfmParceiro>> {
    if (id)
      return (await pb
        .collection('v1_sfm_parceiros')
        .update(id, { dados })) as unknown as SfmDoc<SfmParceiro>
    return (await pb
      .collection('v1_sfm_parceiros')
      .create({ dados })) as unknown as SfmDoc<SfmParceiro>
  },
  async excluir(id: string): Promise<void> {
    await pb.collection('v1_sfm_parceiros').delete(id)
  },
}

export const sfmLinksService = {
  async listar(): Promise<SfmDoc<SfmLink>[]> {
    const r = await pb.collection('v1_sfm_links').getFullList({ sort: 'created' })
    return r.map((x) => doc(x as unknown as SfmDoc<SfmLink>))
  },
  async salvar(dados: SfmLink, id?: string): Promise<SfmDoc<SfmLink>> {
    if (id)
      return (await pb
        .collection('v1_sfm_links')
        .update(id, { dados })) as unknown as SfmDoc<SfmLink>
    return (await pb.collection('v1_sfm_links').create({ dados })) as unknown as SfmDoc<SfmLink>
  },
}

export const sfmSolicitacoesService = {
  async listar(): Promise<SfmDoc<SfmSolicitacao>[]> {
    const r = await pb.collection('v1_sfm_solicitacoes').getFullList({ sort: 'created' })
    return r.map((x) => doc(x as unknown as SfmDoc<SfmSolicitacao>))
  },
  async criar(dados: SfmSolicitacao): Promise<SfmDoc<SfmSolicitacao>> {
    return (await pb
      .collection('v1_sfm_solicitacoes')
      .create({ dados })) as unknown as SfmDoc<SfmSolicitacao>
  },
  async atualizar(id: string, dados: SfmSolicitacao): Promise<SfmDoc<SfmSolicitacao>> {
    return (await pb
      .collection('v1_sfm_solicitacoes')
      .update(id, { dados })) as unknown as SfmDoc<SfmSolicitacao>
  },
}

export const sfmVendasService = {
  async listar(): Promise<SfmDoc<SfmVenda>[]> {
    const r = await pb.collection('v1_sfm_vendas').getFullList({ sort: 'created' })
    return r.map((x) => doc(x as unknown as SfmDoc<SfmVenda>))
  },
  async criar(dados: SfmVenda): Promise<SfmDoc<SfmVenda>> {
    return (await pb.collection('v1_sfm_vendas').create({ dados })) as unknown as SfmDoc<SfmVenda>
  },
  async atualizar(id: string, dados: SfmVenda): Promise<SfmDoc<SfmVenda>> {
    return (await pb
      .collection('v1_sfm_vendas')
      .update(id, { dados })) as unknown as SfmDoc<SfmVenda>
  },
  async excluir(id: string): Promise<void> {
    await pb.collection('v1_sfm_vendas').delete(id)
  },
}

export const sfmComissoesService = {
  async listar(): Promise<SfmDoc<SfmComissao>[]> {
    const r = await pb.collection('v1_sfm_comissoes').getFullList({ sort: 'created' })
    return r.map((x) => doc(x as unknown as SfmDoc<SfmComissao>))
  },
  async criar(dados: SfmComissao): Promise<SfmDoc<SfmComissao>> {
    return (await pb
      .collection('v1_sfm_comissoes')
      .create({ dados })) as unknown as SfmDoc<SfmComissao>
  },
  async atualizar(id: string, dados: SfmComissao): Promise<SfmDoc<SfmComissao>> {
    return (await pb
      .collection('v1_sfm_comissoes')
      .update(id, { dados })) as unknown as SfmDoc<SfmComissao>
  },
}

export const sfmLotesService = {
  async listar(): Promise<SfmDoc<SfmLote>[]> {
    const r = await pb.collection('v1_sfm_lotes').getFullList({ sort: 'created' })
    return r.map((x) => doc(x as unknown as SfmDoc<SfmLote>))
  },
  async criar(dados: SfmLote): Promise<SfmDoc<SfmLote>> {
    return (await pb.collection('v1_sfm_lotes').create({ dados })) as unknown as SfmDoc<SfmLote>
  },
  async atualizar(id: string, dados: SfmLote): Promise<SfmDoc<SfmLote>> {
    return (await pb.collection('v1_sfm_lotes').update(id, { dados })) as unknown as SfmDoc<SfmLote>
  },
}

export const sfmExtratoService = {
  async listar(): Promise<SfmDoc<SfmExtratoItem>[]> {
    const r = await pb.collection('v1_sfm_extrato').getFullList({ sort: 'created' })
    return r.map((x) => doc(x as unknown as SfmDoc<SfmExtratoItem>))
  },
  async criar(dados: SfmExtratoItem): Promise<SfmDoc<SfmExtratoItem>> {
    return (await pb
      .collection('v1_sfm_extrato')
      .create({ dados })) as unknown as SfmDoc<SfmExtratoItem>
  },
}

export const sfmAjustesService = {
  async listar(): Promise<SfmAjuste[]> {
    const r = await pb.collection('v1_sfm_ajustes').getFullList({ sort: 'created' })
    return r.map((x) => (x as unknown as { dados: SfmAjuste }).dados)
  },
  async criar(dados: SfmAjuste): Promise<void> {
    await pb.collection('v1_sfm_ajustes').create({ dados })
  },
}

/* ---------- Estado agregado ---------- */

export function docsParaEstado(docs: {
  regras: SfmDoc<SfmRegras> | null
  ofertas: SfmDoc<SfmOferta>[]
  parceiros: SfmDoc<SfmParceiro>[]
  links: SfmDoc<SfmLink>[]
  solicitacoes: SfmDoc<SfmSolicitacao>[]
  vendas: SfmDoc<SfmVenda>[]
  comissoes: SfmDoc<SfmComissao>[]
  lotes: SfmDoc<SfmLote>[]
  extrato: SfmDoc<SfmExtratoItem>[]
  ajustes: SfmAjuste[]
}): SfmEstado {
  return {
    regras: docs.regras?.dados || null,
    ofertas: docs.ofertas.map((d) => ({ ...d.dados, id: d.id })),
    parceiros: docs.parceiros.map((d) => ({ ...d.dados, id: d.id })),
    links: docs.links.map((d) => ({ ...d.dados, id: d.id })),
    solicitacoes: docs.solicitacoes.map((d) => ({ ...d.dados, id: d.id })),
    vendas: docs.vendas.map((d) => ({ ...d.dados, id: d.id })),
    comissoes: docs.comissoes.map((d) => ({ ...d.dados, id: d.id })),
    lotes: docs.lotes.map((d) => ({ ...d.dados, id: d.id })),
    extrato: docs.extrato.map((d) => ({ ...d.dados, id: d.id })),
    ajustes: docs.ajustes,
  } as SfmEstado
}

export interface SfmRefs {
  regrasId?: string
}

export async function sfmCarregarEstado(): Promise<{ estado: SfmEstado; refs: SfmRefs }> {
  const [
    regras,
    ofertas,
    parceiros,
    links,
    solicitacoes,
    vendas,
    comissoes,
    lotes,
    extrato,
    ajustes,
  ] = await Promise.all([
    sfmRegrasService.carregar(),
    sfmOfertasService.listar(),
    sfmParceirosService.listar(),
    sfmLinksService.listar(),
    sfmSolicitacoesService.listar(),
    sfmVendasService.listar(),
    sfmComissoesService.listar(),
    sfmLotesService.listar(),
    sfmExtratoService.listar(),
    sfmAjustesService.listar(),
  ])
  const docs = {
    regras,
    ofertas,
    parceiros,
    links,
    solicitacoes,
    vendas,
    comissoes,
    lotes,
    extrato,
    ajustes,
  }
  const estado = docsParaEstado(docs)
  if (!estado.regras) estado.regras = (await import('@/lib/sfm')).sfmRegrasPadrao()
  return { estado, refs: { regrasId: regras?.id } }
}

export async function sfmSalvarOferta(o: SfmOferta): Promise<string> {
  const { id, ...dados } = o
  const r = await sfmOfertasService.salvar(dados as SfmOferta, id || undefined)
  return r.id
}

export async function sfmSalvarParceiro(p: SfmParceiro): Promise<string> {
  const { id, ...dados } = p
  const r = await sfmParceirosService.salvar(dados as SfmParceiro, id || undefined)
  return r.id
}

export async function sfmSalvarLink(l: SfmLink): Promise<string> {
  const { id, ...dados } = l
  const r = await sfmLinksService.salvar(dados as SfmLink, id || undefined)
  return r.id
}

export async function sfmSalvarSolicitacao(s: SfmSolicitacao): Promise<string> {
  const { id, ...dados } = s
  if (id) {
    const r = await sfmSolicitacoesService.atualizar(id, dados as SfmSolicitacao)
    return r.id
  }
  const r = await sfmSolicitacoesService.criar(dados as SfmSolicitacao)
  return r.id
}

export async function sfmSalvarVenda(v: SfmVenda): Promise<string> {
  const { id, ...dados } = v
  if (id) {
    const r = await sfmVendasService.atualizar(id, dados as SfmVenda)
    return r.id
  }
  const r = await sfmVendasService.criar(dados as SfmVenda)
  return r.id
}

export async function sfmSalvarComissao(c: SfmComissao): Promise<string> {
  const { id, ...dados } = c
  if (id) {
    const r = await sfmComissoesService.atualizar(id, dados as SfmComissao)
    return r.id
  }
  const r = await sfmComissoesService.criar(dados as SfmComissao)
  return r.id
}

export async function sfmSalvarLote(l: SfmLote): Promise<string> {
  const { id, ...dados } = l
  if (id) {
    const r = await sfmLotesService.atualizar(id, dados as SfmLote)
    return r.id
  }
  const r = await sfmLotesService.criar(dados as SfmLote)
  return r.id
}

export async function sfmSalvarExtrato(e: SfmExtratoItem): Promise<string> {
  const { id, ...dados } = e
  const r = await sfmExtratoService.criar(dados as SfmExtratoItem)
  return r.id
}

export async function sfmSalvarAjuste(a: SfmAjuste): Promise<void> {
  await sfmAjustesService.criar(a)
}

export async function sfmSalvarRegras(regras: SfmRegras, id?: string): Promise<string> {
  const r = await sfmRegrasService.salvar(regras, id)
  return r.id
}

// Semente de ofertas: cria as ofertas de exemplo quando a coleção está vazia.
export async function sfmSemearOfertas(): Promise<void> {
  const atuais = await sfmOfertasService.listar()
  if (atuais.length) return
  const { sfmOfertasExemplo } = await import('@/lib/sfm')
  for (const o of sfmOfertasExemplo()) {
    const { id, ...dados } = o
    await sfmOfertasService.salvar(dados as SfmOferta)
  }
}

export async function sfmExcluirOferta(id: string): Promise<void> {
  await sfmOfertasService.excluir(id)
}

export async function sfmExcluirParceiro(id: string): Promise<void> {
  await sfmParceirosService.excluir(id)
}

export async function sfmExcluirVenda(id: string): Promise<void> {
  await sfmVendasService.excluir(id)
}

/* ---------- Salvamento genérico por coleção ---------- */

// Upsert de um registro JSON na coleção indicada (valores de SFM_COLECOES).
// Atualiza quando o item traz id; cria quando não traz.
export async function sfmSalvarRegistro(
  colecao: string,
  item: object & { id?: string },
): Promise<string> {
  const { id, ...dados } = item as { id?: string } & Record<string, unknown>
  if (id) {
    const r = await pb.collection(colecao).update(id, { dados })
    return r.id
  }
  const r = await pb.collection(colecao).create({ dados })
  return r.id
}
