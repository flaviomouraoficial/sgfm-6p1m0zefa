// REGRA ÚNICA DE ETAPA DO FUNIL (Onda 1)
//
// Antes desta regra, dois campos diziam em que etapa o negócio estava: `etapa_id`
// (novo, criado na Onda 1 do CRM) e `stage` (legado). Cada tela lia um deles, e
// cada caminho de escrita gravava um diferente — o card mudava de coluna na tela
// e voltava depois de recarregar.
//
// A regra, decidida em 09/12/2026:
//   `etapa_id` é a VERDADE. `stage` é derivado dele, sempre.
//
// Este módulo é o único lugar onde a tradução entre os dois acontece. Tela,
// painel, assistente comercial e hook do servidor usam estas funções; ninguém
// repete o mapa. O hook `pocketbase/hooks/deals_normaliza_etapa.js` implementa a
// mesma regra no servidor, para que uma escrita feita por fora da interface
// também seja normalizada.

export type TipoFunil = 'b2b' | 'b2c' | 'posvenda'

export interface EtapaVisivel {
  id: string
  label: string
  color?: string
}

/** Etapas de resultado: fecham o negócio, não são coluna de trabalho. */
export const ETAPAS_RESULTADO = ['won', 'lost'] as const

/** `stage` legado → `etapa_id`. Usado só quando o negócio ainda não tem etapa. */
export const STAGE_PARA_ETAPA: Record<string, string> = {
  lead: 'prospeccao',
  contact: 'reuniao',
  proposal: 'proposta',
  negotiation: 'negociacao',
  won: 'won',
  lost: 'lost',
}

/** `etapa_id` → `stage` derivado, no funil B2B. */
export const ETAPA_PARA_STAGE_B2B: Record<string, string> = {
  prospeccao: 'lead',
  reuniao: 'contact',
  elaboracao_proposta: 'proposal',
  proposta: 'proposal',
  negociacao: 'negotiation',
  fechamento: 'negotiation',
  won: 'won',
  lost: 'lost',
}

export function ehResultado(etapaId?: string | null): boolean {
  return etapaId === 'won' || etapaId === 'lost'
}

/**
 * Deriva o `stage` a partir da etapa. No B2B usa o mapa completo; nos outros
 * funis (etapas próprias como `matriculado`) devolve a própria etapa, que é o
 * comportamento que já existia — não se inventa tradução para etapa de outro
 * funil. Resultado (won/lost) vale para qualquer funil.
 */
export function stageDerivado(etapaId?: string | null, tipoFunil?: TipoFunil | null): string {
  const etapa = String(etapaId || '')
  if (!etapa) return ''
  if (ehResultado(etapa)) return etapa
  if (!tipoFunil || tipoFunil === 'b2b') return ETAPA_PARA_STAGE_B2B[etapa] || etapa
  return etapa
}

/** Etapa a partir do `stage` legado — só para negócio que ainda não tem etapa. */
export function etapaDoStage(stage?: string | null): string {
  const s = String(stage || '')
  if (!s) return ''
  return STAGE_PARA_ETAPA[s] || s
}

/**
 * Coluna em que o negócio aparece no kanban. `etapa_id` manda quando é uma etapa
 * que o funil exibe; senão cai no `stage` legado (negócio antigo, sem etapa).
 */
export function resolverEtapa(
  deal: { etapa_id?: string | null; stage?: string | null },
  tipoFunil: TipoFunil | null | undefined,
  etapasVisiveis: EtapaVisivel[],
): string {
  const etapa = String(deal.etapa_id || '')
  if (etapa && etapasVisiveis.some((e) => e.id === etapa)) return etapa
  const stage = String(deal.stage || '') || 'lead'
  if (!tipoFunil || tipoFunil === 'b2b') return STAGE_PARA_ETAPA[stage] || stage
  return stage
}

/**
 * Payload de escrita: dado o que o usuário escolheu na tela (a etapa), devolve
 * os dois campos coerentes. Todo caminho de escrita passa por aqui.
 */
export function payloadComEtapa(
  etapaId: string,
  tipoFunil: TipoFunil | null | undefined,
  funilId?: string | null,
): { etapa_id: string; stage: string; funil_id?: string } {
  const payload: { etapa_id: string; stage: string; funil_id?: string } = {
    etapa_id: etapaId,
    stage: stageDerivado(etapaId, tipoFunil),
  }
  if (funilId) payload.funil_id = funilId
  return payload
}
