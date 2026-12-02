import pb from '@/lib/pocketbase/client'
import { getErrorMessage } from '@/lib/pocketbase/errors'

/**
 * Metas financeiras — uma linha por ano/mês, com faturamento, despesa, custo
 * e margem alvo. Persistidas na coleção v1_metas_financeiras (PocketBase),
 * com regra de escrita restrita a admin.
 */

export interface MetaFinanceiraMensal {
  mes: number // 1–12
  metaFaturamento: number
  metaDespesa: number
  metaCusto: number
  metaMargemPercentual: number
}

export interface MetasFinanceirasAno {
  ano: number
  meses: MetaFinanceiraMensal[] // sempre 12 entradas (1..12)
  metaAnualFaturamento: number
}

const COLECAO = 'v1_metas_financeiras'

const mesVazio = (mes: number): MetaFinanceiraMensal => ({
  mes,
  metaFaturamento: 0,
  metaDespesa: 0,
  metaCusto: 0,
  metaMargemPercentual: 0,
})

export function mesNomeCurto(mes: number): string {
  return new Date(2024, mes - 1, 1).toLocaleDateString('pt-BR', { month: 'short' })
}

/** Carrega as metas do ano. Nunca lança: sem dados/regra, retorna estado vazio. */
export async function carregarMetasFinanceiras(ano: number): Promise<MetasFinanceirasAno> {
  const meses: MetaFinanceiraMensal[] = Array.from({ length: 12 }, (_, i) => mesVazio(i + 1))
  const out: MetasFinanceirasAno = { ano, meses, metaAnualFaturamento: 0 }

  try {
    const recs = (await pb.collection(COLECAO).getFullList({
      filter: `ano = ${ano}`,
      requestKey: null,
    })) as any[]
    for (const r of recs) {
      const m = Number(r.mes)
      if (m < 1 || m > 12) continue
      out.meses[m - 1] = {
        mes: m,
        metaFaturamento: Number(r.meta_faturamento) || 0,
        metaDespesa: Number(r.meta_despesa) || 0,
        metaCusto: Number(r.meta_custo) || 0,
        metaMargemPercentual: Number(r.meta_margem_percentual) || 0,
      }
    }
  } catch {
    return out
  }

  // Meta anual = maior soma mensal informada; se nenhum mês tem faturamento
  // mas o painel antigo guardava um alvo anual, o chamador pode passar como
  // fallback (ver carregarMetasComFallback).
  const somaMensal = out.meses.reduce((a, m) => a + m.metaFaturamento, 0)
  out.metaAnualFaturamento = somaMensal
  return out
}

/** Metas do ano + fallback do alvo anual legado (settings_store), se vazio. */
export async function carregarMetasComFallback(
  ano: number,
  alvoAnualLegado: number,
): Promise<MetasFinanceirasAno> {
  const metas = await carregarMetasFinanceiras(ano)
  if (metas.metaAnualFaturamento <= 0 && alvoAnualLegado > 0) {
    // Sem metas mensais gravadas: propaga o alvo anual do modal antigo como
    // referência (não inventa meses; apenas alimenta o acumulado do ano).
    metas.metaAnualFaturamento = alvoAnualLegado
  }
  return metas
}

/** Salva as 12 metas mensais do ano (apaga valores zerados → sem lixo no banco). */
export async function salvarMetasFinanceiras(
  ano: number,
  meses: MetaFinanceiraMensal[],
): Promise<void> {
  const recs = (await pb.collection(COLECAO).getFullList({
    filter: `ano = ${ano}`,
    requestKey: null,
  })) as any[]

  for (const m of meses) {
    const valores = {
      meta_faturamento: m.metaFaturamento || 0,
      meta_despesa: m.metaDespesa || 0,
      meta_custo: m.metaCusto || 0,
      meta_margem_percentual: m.metaMargemPercentual || 0,
    }
    const vazio = Object.values(valores).every((v) => !v)
    const existente = recs.find((r) => Number(r.mes) === m.mes)

    try {
      if (existente && vazio) {
        await pb.collection(COLECAO).delete(existente.id)
      } else if (existente) {
        await pb.collection(COLECAO).update(existente.id, valores)
      } else if (!vazio) {
        await pb.collection(COLECAO).create({ ano, mes: m.mes, ...valores })
      }
    } catch (e) {
      throw new Error(getErrorMessage(e) || `Falha ao salvar a meta de ${mesNomeCurto(m.mes)}.`)
    }
  }
}

/** Soma os meses já gravados no banco para o acumulado do ano (1..mês atual). */
export function somarAte(metas: MetasFinanceirasAno, mesFinal: number) {
  let faturamento = 0
  let despesa = 0
  let custo = 0
  let mesesComMeta = 0
  let somaMargemComMeta = 0
  for (let m = 1; m <= mesFinal; m++) {
    const meta = metas.meses[m - 1]
    faturamento += meta.metaFaturamento
    despesa += meta.metaDespesa
    custo += meta.metaCusto
    if (meta.metaFaturamento > 0 || meta.metaDespesa > 0) mesesComMeta++
    if (meta.metaMargemPercentual > 0) somaMargemComMeta += meta.metaMargemPercentual
  }
  return {
    faturamento,
    despesa,
    custo,
    mesesComMeta,
    margemMediaAlvo: mesesComMeta > 0 ? somaMargemComMeta / mesesComMeta : 0,
  }
}

// ——— Realizado ———

export interface IndicadorRealizado {
  realizado: number
  meta: number | null // null = sem meta definida
  percentual: number | null
  tendencia: 'subindo' | 'descendo' | 'estavel'
  variacaoTendencia: number // % de variação vs período anterior
}

export function calcularTendencia(
  serieAtual: number[],
  serieAnterior: number[],
): { tendencia: 'subindo' | 'descendo' | 'estavel'; variacao: number } {
  const soma = (arr: number[]) => arr.reduce((a, b) => a + b, 0)
  const atual = soma(serieAtual)
  const anterior = soma(serieAnterior)
  if (anterior <= 0) return { tendencia: atual > 0 ? 'subindo' : 'estavel', variacao: 0 }
  const variacao = ((atual - anterior) / anterior) * 100
  if (Math.abs(variacao) < 1) return { tendencia: 'estavel', variacao }
  return { tendencia: variacao > 0 ? 'subindo' : 'descendo', variacao }
}
