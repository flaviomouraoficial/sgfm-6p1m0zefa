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

export interface SugestoesCrm {
  empresas: string[]
  projetos: string[]
}

export const pesquisaService = {
  async listarRespostas(): Promise<RegistroResposta[]> {
    const recs = await pb.collection(COLECAO).getFullList({
      sort: '-created',
      requestKey: null,
    })
    return recs.map((r: any) => ({
      id: r.id,
      created: r.created,
      ...r,
    })) as unknown as RegistroResposta[]
  },

  async gravarResposta(payload: Record<string, unknown>): Promise<string> {
    const rec = await pb.collection(COLECAO).create(payload)
    return rec.id
  },

  async listarMetas(): Promise<RegistroMeta[]> {
    const recs = await pb.collection(COLECAO_METAS).getFullList({
      sort: 'titulo',
      requestKey: null,
    })
    return recs as unknown as RegistroMeta[]
  },

  async salvarMeta(id: string, dados: Partial<RegistroMeta>): Promise<void> {
    await pb.collection(COLECAO_METAS).update(id, dados)
  },

  async criarMeta(dados: Partial<RegistroMeta>): Promise<void> {
    await pb.collection(COLECAO_METAS).create(dados)
  },

  async listarTextos(): Promise<RegistroTexto[]> {
    const recs = await pb.collection(COLECAO_TEXTOS).getFullList({
      requestKey: null,
    })
    return recs as unknown as RegistroTexto[]
  },

  async salvarTexto(id: string, conteudo: string): Promise<void> {
    await pb.collection(COLECAO_TEXTOS).update(id, { conteudo })
  },

  /** Empresas e temas de projetos vindos do CRM (v1_clientes) para sugerir no formulário. */
  async sugestoesCrm(): Promise<SugestoesCrm> {
    const empresasSet = new Set<string>()
    const projetosSet = new Set<string>()
    try {
      const clientes = await pb.collection('v1_clientes').getFullList({
        fields: 'name,razao_social',
        sort: '-created',
        requestKey: null,
      })
      for (const c of clientes as any[]) {
        if (c.name) empresasSet.add(c.name)
        else if (c.razao_social) empresasSet.add(c.razao_social)
      }
    } catch {
      // coleção pode não ter esses campos — segue com o que houver
    }
    try {
      const propostas = await pb.collection('v1_proposals').getFullList({
        sort: '-created',
        requestKey: null,
      })
      for (const p of propostas as any[]) {
        if (p.title) projetosSet.add(p.title)
      }
    } catch {
      // segue sem propostas
    }
    try {
      const contratos = await pb.collection('v1_contratos_treinamento').getFullList({
        fields: 'objeto_descricao,cliente_id',
        sort: '-created',
        requestKey: null,
      })
      for (const c of contratos as any[]) {
        if (c.objeto_descricao) projetosSet.add(c.objeto_descricao)
      }
    } catch {
      // segue sem contratos
    }
    return {
      empresas: Array.from(empresasSet)
        .filter(Boolean)
        .sort((a, b) => a.localeCompare(b, 'pt-BR')),
      projetos: Array.from(projetosSet)
        .filter(Boolean)
        .sort((a, b) => a.localeCompare(b, 'pt-BR')),
    }
  },
}

export { chaveProjeto }
