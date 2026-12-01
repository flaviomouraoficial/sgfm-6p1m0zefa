import pb from '@/lib/pocketbase/client'
import { chaveProjeto, type RegistroResposta } from '@/lib/pesquisa-satisfacao'

const COLECAO = 'v1_pesquisa_respostas'
const COLECAO_METAS = 'v1_pesquisa_metas'
const COLECAO_TEXTOS = 'v1_pesquisa_textos'

export interface RegistroMeta {
  id: string
  titulo: string
  indicador: string
  tipo: string
  valor_alvo: number
  ativo: boolean
}

export interface RegistroTexto {
  id: string
  chave: string
  conteudo: string
}

export interface TextosFormulario {
  titulo_abertura: string
  texto_abertura: string
  instrucao_notas: string
  titulo_etapa_identificacao: string
  titulo_etapa_notas: string
  titulo_etapa_recomendacao: string
  titulo_etapa_decisao: string
  titulo_etapa_abertas: string
  titulo_etapa_continuidade: string
  titulo_encerramento: string
  texto_encerramento: string
}

export const TEXTOS_PADRAO: TextosFormulario = {
  titulo_abertura: 'Como foi sua experiência com a nossa entrega',
  texto_abertura:
    'São cerca de 4 minutos. Suas respostas chegam direto para mim. É com elas que eu ajusto a próxima entrega.',
  instrucao_notas:
    'Se algum item não se aplicou ao seu projeto, marque "Não se aplica". Não escolha um número por educação.',
  titulo_etapa_identificacao: 'Identificação',
  titulo_etapa_notas: 'Notas',
  titulo_etapa_recomendacao: 'Recomendação',
  titulo_etapa_decisao: 'Decisão de compra',
  titulo_etapa_abertas: 'Perguntas abertas',
  titulo_etapa_continuidade: 'Continuidade',
  titulo_encerramento: 'Obrigado pela sua avaliação',
  texto_encerramento:
    'Obrigado! Sua avaliação foi registrada e vai ajudar a ajustar a próxima entrega.',
}

// Chaves semeadas na migração 0101 → chaves atuais do formulário
const CHAVES_LEGADAS: Record<string, string> = {
  abertura_titulo: 'titulo_abertura',
  abertura_texto: 'texto_abertura',
}

// Chave canônica → chave esperada pela página pública /pesquisa
const CHAVES_PUBLICO: Record<string, string> = {
  instrucao_notas: 'instrucao_etapa2',
}

const CAMPOS_META = ['media_geral_alvo', 'indice_recomendacao_alvo', 'pct_9_10_alvo'] as const
export type CampoMeta = (typeof CAMPOS_META)[number]

export type MetasFormulario = Record<CampoMeta, number | null>

export const METAS_PADRAO: MetasFormulario = {
  media_geral_alvo: 9,
  indice_recomendacao_alvo: 60,
  pct_9_10_alvo: 70,
}

// indicador no banco → campo do formulário
const INDICADORES: Record<string, CampoMeta> = {
  media_geral: 'media_geral_alvo',
  indice_recomendacao: 'indice_recomendacao_alvo',
  pct_9_10: 'pct_9_10_alvo',
}

const TITULOS_META: Record<CampoMeta, { titulo: string; indicador: string; tipo: string }> = {
  media_geral_alvo: { titulo: 'Média geral alvo', indicador: 'media_geral', tipo: 'media' },
  indice_recomendacao_alvo: {
    titulo: 'Índice de recomendação alvo',
    indicador: 'indice_recomendacao',
    tipo: 'indice',
  },
  pct_9_10_alvo: { titulo: '% de notas 9-10 alvo', indicador: 'pct_9_10', tipo: 'percentual' },
}

export const pesquisaService = {
  // ATENÇÃO: v1_pesquisa_respostas NÃO tem autodate created/updated — toda query
  // com sort (ou filtro por "created") responde 400. Buscar SEM sort; ordenação
  // e filtragem por data ficam no cliente, pelo campo próprio criado_em.
  async listarRespostas(): Promise<RegistroResposta[]> {
    const recs = await pb.collection(COLECAO).getFullList({ requestKey: null })
    return recs
      .map((r: any) => ({
        id: r.id,
        criado_em: r.criado_em,
        ...r,
      }))
      .sort((a: RegistroResposta, b: RegistroResposta) => {
        const da = a.criado_em ? new Date(a.criado_em).getTime() : 0
        const db = b.criado_em ? new Date(b.criado_em).getTime() : 0
        return db - da // mais recentes primeiro
      }) as unknown as RegistroResposta[]
  },

  async gravarResposta(payload: Record<string, unknown>): Promise<string> {
    const rec = await pb.collection(COLECAO).create(payload)
    return rec.id
  },

  /** Exclui uma avaliação (somente admin — regra do banco exige role admin). */
  async excluirResposta(id: string): Promise<void> {
    await pb.collection(COLECAO).delete(id)
  },

  /** Metas detalhadas (linhas brutas) — usada pela gestão de metas. */
  async listarMetas(): Promise<MetasFormulario> {
    let recs: any[] = []
    try {
      recs = (await pb.collection(COLECAO_METAS).getFullList({
        requestKey: null,
      })) as any[]
    } catch {
      return { ...METAS_PADRAO }
    }
    const out: MetasFormulario = { ...METAS_PADRAO }
    for (const r of recs) {
      const campo = INDICADORES[r.indicador]
      if (campo && r.valor_alvo != null) out[campo] = Number(r.valor_alvo)
    }
    return out
  },

  async carregarMetas(): Promise<MetasFormulario> {
    return this.listarMetas()
  },

  async salvarMetas(metas: MetasFormulario): Promise<void> {
    const recs = (await pb.collection(COLECAO_METAS).getFullList({
      requestKey: null,
    })) as any[]
    for (const campo of CAMPOS_META) {
      const meta = TITULOS_META[campo]
      const valor = metas[campo]
      const existente = recs.find((r) => r.indicador === meta.indicador)
      if (existente) {
        await pb.collection(COLECAO_METAS).update(existente.id, { valor_alvo: valor })
      } else {
        await pb.collection(COLECAO_METAS).create({
          titulo: meta.titulo,
          indicador: meta.indicador,
          tipo: meta.tipo,
          valor_alvo: valor,
          ativo: true,
        })
      }
    }
  },

  /** Textos do formulário normalizados (chaves atuais) para o painel de configurações. */
  async carregarTextos(): Promise<TextosFormulario> {
    let recs: any[] = []
    try {
      recs = (await pb.collection(COLECAO_TEXTOS).getFullList({
        requestKey: null,
      })) as any[]
    } catch {
      return { ...TEXTOS_PADRAO }
    }
    const out: TextosFormulario = { ...TEXTOS_PADRAO }
    for (const r of recs) {
      const chave = CHAVES_LEGADAS[r.chave] || r.chave
      if (chave in out && typeof r.conteudo === 'string' && r.conteudo !== '') {
        ;(out as Record<string, string>)[chave] = r.conteudo
      }
    }
    return out
  },

  async salvarTextos(textos: TextosFormulario): Promise<void> {
    const recs = (await pb.collection(COLECAO_TEXTOS).getFullList({
      requestKey: null,
    })) as any[]
    for (const [chave, conteudo] of Object.entries(textos)) {
      const existente = recs.find((r) => r.chave === chave || CHAVES_LEGADAS[r.chave] === chave)
      if (existente) {
        await pb.collection(COLECAO_TEXTOS).update(existente.id, { conteudo })
      } else {
        await pb.collection(COLECAO_TEXTOS).create({ chave, conteudo, ativo: true })
      }
    }
  },

  /** Textos para o formulário público (chaves esperadas pela página /pesquisa). */
  async listarTextos(): Promise<RegistroTexto[]> {
    const recs = (await pb.collection(COLECAO_TEXTOS).getFullList({
      requestKey: null,
    })) as any[]
    return recs.map((r: any) => {
      const canonica = CHAVES_LEGADAS[r.chave] || r.chave
      return {
        id: r.id,
        chave: CHAVES_PUBLICO[canonica] || canonica,
        conteudo: r.conteudo,
      }
    }) as RegistroTexto[]
  },

  async salvarTexto(id: string, conteudo: string): Promise<void> {
    await pb.collection(COLECAO_TEXTOS).update(id, { conteudo })
  },
}

export { chaveProjeto }
