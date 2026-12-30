// Serviço do Termômetro da Liderança (admin) — coleção v1_termometro_respostas
import { pb } from '@/lib/pocketbase/client'

export interface TermometroRegistro {
  id: string
  nome: string
  email: string
  whatsapp: string
  segmento: string
  contexto: Record<string, string>
  avaliacao: Record<string, number>
  bloco6: Record<string, number> | null
  respostasAbertas: { desafio?: string; decisao?: string; noventa?: string } | null
  pontuacaoBlocos: { name: string; short: string; avg: number; pct: number }[] | null
  pontuacaoFinal: number
  classificacao: string
  notaBloco6: number | null
  data: string
  created: string
  updated: string
  [key: string]: unknown
}

const CAMPOS =
  'id,nome,email,whatsapp,segmento,contexto,avaliacao,bloco6,respostasAbertas,pontuacaoBlocos,pontuacaoFinal,classificacao,notaBloco6,data,created,updated'

export const termometroService = {
  async listar(
    pagina = 1,
    porPagina = 20,
    busca = '',
  ): Promise<{
    itens: TermometroRegistro[]
    total: number
    totalPaginas: number
    pagina: number
  }> {
    const filtro = busca.trim()
      ? `(nome ~ "${busca.trim()}" || email ~ "${busca.trim()}" || segmento ~ "${busca.trim()}")`
      : ''
    const res = await pb.collection('v1_termometro_respostas').getList(pagina, porPagina, {
      sort: '-created',
      filter: filtro || undefined,
    })
    return {
      itens: res.items as unknown as TermometroRegistro[],
      total: res.totalItems,
      totalPaginas: res.totalPages,
      pagina: res.page,
    }
  },

  async buscar(id: string): Promise<TermometroRegistro> {
    return (await pb
      .collection('v1_termometro_respostas')
      .getOne(id)) as unknown as TermometroRegistro
  },

  /** Atualiza campos de identificação e recalcula a pontuação a partir das notas. */
  async salvar(rec: {
    id: string
    nome: string
    email: string
    whatsapp: string
    segmento: string
    avaliacao: Record<string, number>
    pontuacaoFinal: number
    classificacao: string
    pontuacaoBlocos: { name: string; short: string; avg: number; pct: number }[]
  }): Promise<void> {
    await pb.collection('v1_termometro_respostas').update(rec.id, {
      nome: rec.nome.trim(),
      email: rec.email.trim(),
      whatsapp: rec.whatsapp.trim(),
      segmento: rec.segmento.trim(),
      avaliacao: rec.avaliacao,
      pontuacaoFinal: rec.pontuacaoFinal,
      classificacao: rec.classificacao,
      pontuacaoBlocos: rec.pontuacaoBlocos,
    })
  },

  async excluir(id: string): Promise<void> {
    await pb.collection('v1_termometro_respostas').delete(id)
  },
}
