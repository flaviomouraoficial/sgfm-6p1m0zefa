import pb from '@/lib/pocketbase/client'
import { getErrorMessage } from '@/lib/pocketbase/errors'

/**
 * Funis e motivos de perda do CRM — coleções v1_crm_funis e
 * v1_crm_motivos_perda (Onda 1 do CRM). Escrita restrita a admin
 * (regras da coleção); leitura autenticada.
 */

export interface CrmEtapa {
  id: string
  label: string
  color: string
}

export interface CrmFunil {
  id: string
  nome: string
  tipo: 'b2b' | 'b2c' | 'posvenda'
  etapas: CrmEtapa[]
  ativo: boolean
}

export interface CrmMotivoPerda {
  id: string
  nome: string
  ativo: boolean
  ordem: number
}

const COLECAO_FUNIS = 'v1_crm_funis'
const COLECAO_MOTIVOS = 'v1_crm_motivos_perda'

function mapFunil(r: any): CrmFunil {
  const etapas = Array.isArray(r.etapas_json) ? r.etapas_json : []
  return {
    id: r.id,
    nome: r.nome || '',
    tipo: r.tipo || 'b2b',
    etapas: etapas.map((e: any) => ({
      id: String(e.id || ''),
      label: String(e.label || ''),
      color: String(e.color || '#94a3b8'),
    })),
    ativo: !!r.ativo,
  }
}

/** Lista os funis ativos ordenados por criação. Nunca lança (estado vazio). */
export async function listarFunis(): Promise<CrmFunil[]> {
  try {
    const recs = (await pb.collection(COLECAO_FUNIS).getFullList({
      requestKey: null,
    })) as any[]
    return recs.map(mapFunil)
  } catch {
    return []
  }
}

/** Lista os motivos de perda ativos, ordenados por ordem. Nunca lança. */
export async function listarMotivosPerda(): Promise<CrmMotivoPerda[]> {
  try {
    const recs = (await pb.collection(COLECAO_MOTIVOS).getFullList({
      requestKey: null,
    })) as any[]
    return recs
      .map((r) => ({
        id: r.id,
        nome: r.nome || '',
        ativo: !!r.ativo,
        ordem: Number(r.ordem) || 0,
      }))
      .sort((a, b) => a.ordem - b.ordem)
  } catch {
    return []
  }
}

/** Salva (renomeia funil, reordena/adiciona/remove etapas) de um funil. */
export async function salvarEtapasFunil(funilId: string, etapas: CrmEtapa[]): Promise<void> {
  try {
    await pb.collection(COLECAO_FUNIS).update(funilId, { etapas_json: etapas })
  } catch (e) {
    throw new Error(getErrorMessage(e) || 'Falha ao salvar as etapas do funil.')
  }
}

/** Renomeia um funil. */
export async function renomearFunil(funilId: string, nome: string): Promise<void> {
  try {
    await pb.collection(COLECAO_FUNIS).update(funilId, { nome })
  } catch (e) {
    throw new Error(getErrorMessage(e) || 'Falha ao renomear o funil.')
  }
}

/** Ativa/desativa um motivo de perda e devolve o registro atualizado. */
export async function alternarMotivoPerda(
  motivoId: string,
  ativo: boolean,
): Promise<CrmMotivoPerda> {
  try {
    const r = (await pb
      .collection(COLECAO_MOTIVOS)
      .update(motivoId, { ativo })) as any
    return { id: r.id, nome: r.nome || '', ativo: !!r.ativo, ordem: Number(r.ordem) || 0 }
  } catch (e) {
    throw new Error(getErrorMessage(e) || 'Falha ao atualizar o motivo de perda.')
  }
}

/** Busca o funil B2B (usado como destino dos deals legados sem funil_id). */
export function funilB2b(funis: CrmFunil[]): CrmFunil | null {
  return funis.find((f) => f.tipo === 'b2b') || null
}
