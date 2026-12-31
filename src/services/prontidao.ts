// Persistência do diagnóstico "Prontidão da Equipe" — coleção v1_prontidao_respostas.
// Mesmo padrão de src/services/termometro.ts.
import pb from '@/lib/pocketbase/client'

export interface ProntidaoAbertas {
  gargalos: string
  forcas: string
  plano90: string
}

export interface ProntidaoRegistro {
  id: string
  nome: string
  email: string
  whatsapp: string
  empresa: string
  respostas: Record<string, number>
  respostasAbertas: ProntidaoAbertas | null
  pontuacaoDimensoes: Record<string, number> | null
  pontuacaoFinal: number
  classificacao: string
  data: string
  created: string
  updated?: string
}

export interface ProntidaoPayload {
  nome: string
  email: string
  whatsapp: string
  empresa: string
  respostas: Record<string, number>
  respostasAbertas: ProntidaoAbertas
  pontuacaoDimensoes: Record<string, number>
  pontuacaoFinal: number
  classificacao: string
  data: string
}

export const prontidaoService = {
  async salvar(payload: ProntidaoPayload): Promise<ProntidaoRegistro> {
    return (await pb
      .collection('v1_prontidao_respostas')
      .create(payload)) as unknown as ProntidaoRegistro
  },

  async listar(): Promise<ProntidaoRegistro[]> {
    return (await pb
      .collection('v1_prontidao_respostas')
      .getFullList({ sort: '-created' })) as unknown as ProntidaoRegistro[]
  },

  async atualizar(id: string, dados: Partial<ProntidaoPayload>): Promise<ProntidaoRegistro> {
    return (await pb
      .collection('v1_prontidao_respostas')
      .update(id, dados)) as unknown as ProntidaoRegistro
  },

  async excluir(id: string): Promise<void> {
    await pb.collection('v1_prontidao_respostas').delete(id)
  },
}
