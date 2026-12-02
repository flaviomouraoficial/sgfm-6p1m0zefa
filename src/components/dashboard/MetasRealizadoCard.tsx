import { useEffect, useState, useCallback } from 'react'
import { useMainStore } from '@/stores/main'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { ForecastModal } from '@/components/dashboard/ForecastModal'
import {
  carregarMetasComFallback,
  somarAte,
  calcularTendencia,
  mesNomeCurto,
  type MetasFinanceirasAno,
} from '@/services/metasFinanceiras'
import { cn } from '@/lib/utils'
import { Target, TrendingUp, TrendingDown, Minus, Settings2, ArrowUpRight } from 'lucide-react'

type Sinal = 'acima' | 'abaixo' | 'neutro'

interface LinhaIndicador {
  chave: string
  titulo: string
  realizado: number
  meta: number | null
  percentual: number | null
  sinal: Sinal
  tendencia: 'subindo' | 'descendo' | 'estavel'
  variacaoTendencia: number
  formatoPercentual: boolean
  bomQuandoAcima: boolean // margem/faturamento: acima é bom; despesa/custo: abaixo é bom
}

const fmtBRL = (v: number) =>
  new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    maximumFractionDigits: 0,
  }).format(v)

const fmtPct = (v: number) => `${v.toFixed(1).replace('.', ',')}%`

export function MetasRealizadoCard() {
  const { transactions: allTransactions, annualRevenueTarget, selectedEmpresaId } = useMainStore()
  const [metas, setMetas] = useState<MetasFinanceirasAno | null>(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [carregando, setCarregando] = useState(true)

  const transactions = allTransactions.filter((t: any) => {
    if (
      selectedEmpresaId &&
      selectedEmpresaId !== 'todas' &&
      t.empresa_id &&
      t.empresa_id !== selectedEmpresaId
    ) {
      return false
    }
    return true
  })

  const recarregar = useCallback(async () => {
    setCarregando(true)
    const m = await carregarMetasComFallback(new Date().getFullYear(), annualRevenueTarget)
    setMetas(m)
    setCarregando(false)
  }, [annualRevenueTarget])

  useEffect(() => {
    recarregar()
  }, [recarregar])

  const hoje = new Date()
  const ano = hoje.getFullYear()
  const mesAtual = hoje.getMonth() + 1

  // ——— Realizado: v1_transactions com status Pago
  const pagos = transactions.filter((t: any) => (t.status || '').toLowerCase() === 'pago')
  const noMes = (t: any, m: number) => {
    if (!t.date) return false
    const [a, mm] = String(t.date).split('-')
    return Number(a) === ano && Number(mm) === m
  }

  const receitaMes = (m: number) =>
    pagos
      .filter((t: any) => t.type === 'Receita' && noMes(t, m))
      .reduce((a, t: any) => a + (Number(t.amount) || 0), 0)
  const despesaMes = (m: number) =>
    pagos
      .filter((t: any) => t.type === 'Despesa' && noMes(t, m))
      .reduce((a, t: any) => a + (Number(t.amount) || 0), 0)
  // Custos: mesma classificação de CPV usada no DRE
  const ehCusto = (t: any) => {
    if (t.type !== 'Despesa') return false
    const cat = String(t.category || t.classification || '').toLowerCase()
    return cat.includes('custo') || cat.includes('cpv') || cat.includes('comiss')
  }
  const custoMes = (m: number) =>
    pagos
      .filter((t: any) => ehCusto(t) && noMes(t, m))
      .reduce((a, t: any) => a + (Number(t.amount) || 0), 0)

  const serieMes = (fn: (m: number) => number, meses: number[]) => meses.map(fn)

  const indicadores: LinhaIndicador[] = (() => {
    if (!metas) return []
    const linhas: LinhaIndicador[] = []

    const acumuladoMeses = Array.from({ length: mesAtual }, (_, i) => i + 1)
    const mesesAnteriores = Array.from({ length: Math.max(0, mesAtual - 3) }, (_, i) => i + 1)
    const mesesUltimos3 = acumuladoMeses.slice(-3)

    // Faturamento
    const fatAcum = acumuladoMeses.reduce((a, m) => a + receitaMes(m), 0)
    const metaFat = somarAte(metas, mesAtual).faturamento
    linhas.push(
      montarLinha({
        chave: 'faturamento',
        titulo: 'Faturamento',
        realizadoPeriodo: fatAcum,
        metaPeriodo: metaFat,
        serieAtual: serieMes(receitaMes, mesesUltimos3),
        serieAnterior: serieMes(receitaMes, mesesAnteriores),
        bomQuandoAcima: true,
        formatoPercentual: false,
      }),
    )

    // Despesa
    const despAcum = acumuladoMeses.reduce((a, m) => a + despesaMes(m), 0)
    const metaDesp = somarAte(metas, mesAtual).despesa
    linhas.push(
      montarLinha({
        chave: 'despesa',
        titulo: 'Despesas',
        realizadoPeriodo: despAcum,
        metaPeriodo: metaDesp,
        serieAtual: serieMes(despesaMes, mesesUltimos3),
        serieAnterior: serieMes(despesaMes, mesesAnteriores),
        bomQuandoAcima: false,
        formatoPercentual: false,
      }),
    )

    // Custo (meta própria, quando existir)
    const custoAcum = acumuladoMeses.reduce((a, m) => a + custoMes(m), 0)
    const metaCusto = somarAte(metas, mesAtual).custo
    if (metaCusto > 0) {
      linhas.push(
        montarLinha({
          chave: 'custo',
          titulo: 'Custos',
          realizadoPeriodo: custoAcum,
          metaPeriodo: metaCusto,
          serieAtual: serieMes(custoMes, mesesUltimos3),
          serieAnterior: serieMes(custoMes, mesesAnteriores),
          bomQuandoAcima: false,
          formatoPercentual: false,
        }),
      )
    }

    // Margem (realizada derivada de v1_transactions: (receita − despesa) / receita)
    const margemRealizada = fatAcum > 0 ? ((fatAcum - despAcum) / fatAcum) * 100 : 0
    const metaMargem = somarAte(metas, mesAtual).margemMediaAlvo
    const margemDoMes = (m: number) => {
      const r = receitaMes(m)
      return r > 0 ? ((r - despesaMes(m)) / r) * 100 : 0
    }
    linhas.push(
      montarLinha({
        chave: 'margem',
        titulo: 'Margem',
        realizadoPeriodo: margemRealizada,
        metaPeriodo: metaMargem,
        serieAtual: serieMes(margemDoMes, mesesUltimos3),
        serieAnterior: serieMes(margemDoMes, mesesAnteriores),
        bomQuandoAcima: true,
        formatoPercentual: true,
      }),
    )

    return linhas
  })()

  // Estado vazio quando NENHUMA meta mensal está gravada (o alvo anual legado
  // não conta como meta definida — só é usado como referência no modal).
  const temMeta = indicadores.some((i) => i.meta != null)

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Target className="h-4 w-4 text-primary" />
          Metas × Realizado
          <span className="text-xs font-normal text-muted-foreground">
            ({ano} · jan–{mesNomeCurto(mesAtual).replace('.', '')} acumulado)
          </span>
        </CardTitle>
        <Button variant="outline" size="sm" onClick={() => setModalOpen(true)}>
          <Settings2 className="h-4 w-4 mr-1" />
          Configurar metas
        </Button>
      </CardHeader>
      <CardContent>
        {carregando ? (
          <p className="text-sm text-muted-foreground py-6 text-center">Carregando metas…</p>
        ) : !temMeta ? (
          <div className="text-center py-8 space-y-3">
            <Target className="h-8 w-8 mx-auto text-muted-foreground/40" />
            <p className="text-sm text-muted-foreground">
              Nenhuma meta financeira definida para {ano}. Defina metas de faturamento, despesas,
              custos e margem para acompanhar o realizado.
            </p>
            <Button size="sm" onClick={() => setModalOpen(true)}>
              Definir metas
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {indicadores.map((i) => (
              <IndicadorBox key={i.chave} linha={i} />
            ))}
          </div>
        )}
      </CardContent>

      <ForecastModal
        open={modalOpen}
        onOpenChange={(o) => {
          setModalOpen(o)
          if (!o) recarregar()
        }}
      />
    </Card>
  )
}

function montarLinha(p: {
  chave: string
  titulo: string
  realizadoPeriodo: number
  metaPeriodo: number
  serieAtual: number[]
  serieAnterior: number[]
  bomQuandoAcima: boolean
  formatoPercentual: boolean
}): LinhaIndicador {
  const temMetaLocal = p.metaPeriodo > 0
  const percentual = temMetaLocal ? (p.realizadoPeriodo / p.metaPeriodo) * 100 : null
  let sinal: Sinal = 'neutro'
  if (temMetaLocal && percentual != null) {
    const atingiu = p.bomQuandoAcima
      ? p.realizadoPeriodo >= p.metaPeriodo
      : p.realizadoPeriodo <= p.metaPeriodo
    sinal = atingiu ? 'acima' : 'abaixo'
  }
  const { tendencia, variacao } = calcularTendencia(p.serieAtual, p.serieAnterior)
  return {
    chave: p.chave,
    titulo: p.titulo,
    realizado: p.realizadoPeriodo,
    meta: temMetaLocal ? p.metaPeriodo : null,
    percentual,
    sinal,
    tendencia,
    variacaoTendencia: variacao,
    formatoPercentual: p.formatoPercentual,
    bomQuandoAcima: p.bomQuandoAcima,
  }
}

function IndicadorBox({ linha }: { linha: LinhaIndicador }) {
  const corSinal =
    linha.sinal === 'acima'
      ? 'text-green-600 dark:text-green-400'
      : linha.sinal === 'abaixo'
        ? 'text-red-600 dark:text-red-400'
        : 'text-muted-foreground'

  const situacao =
    linha.sinal === 'acima'
      ? linha.bomQuandoAcima
        ? 'meta atingida'
        : 'dentro do limite'
      : linha.bomQuandoAcima
        ? 'abaixo da meta'
        : 'acima do limite'

  return (
    <div className="rounded-lg border p-4 space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium">{linha.titulo}</span>
        {linha.tendencia === 'subindo' ? (
          <span
            className="flex items-center gap-1 text-xs text-green-600 dark:text-green-400"
            title="Tendência de alta vs. meses anteriores"
          >
            <TrendingUp className="h-3.5 w-3.5" />
            {fmtPct(Math.abs(linha.variacaoTendencia))}
          </span>
        ) : linha.tendencia === 'descendo' ? (
          <span
            className="flex items-center gap-1 text-xs text-red-600 dark:text-red-400"
            title="Tendência de queda vs. meses anteriores"
          >
            <TrendingDown className="h-3.5 w-3.5" />
            {fmtPct(Math.abs(linha.variacaoTendencia))}
          </span>
        ) : (
          <span
            className="flex items-center gap-1 text-xs text-muted-foreground"
            title="Estável vs. meses anteriores"
          >
            <Minus className="h-3.5 w-3.5" />
            estável
          </span>
        )}
      </div>

      <div className={cn('text-xl font-bold', linha.sinal !== 'neutro' && corSinal)}>
        {linha.formatoPercentual ? fmtPct(linha.realizado) : fmtBRL(linha.realizado)}
      </div>

      <div className="text-xs text-muted-foreground">
        {linha.meta != null ? (
          <>
            Meta:{' '}
            <span className="font-medium text-foreground">
              {linha.formatoPercentual ? fmtPct(linha.meta) : fmtBRL(linha.meta)}
            </span>
          </>
        ) : (
          'Sem meta definida'
        )}
      </div>

      {linha.percentual != null && (
        <div className="space-y-1">
          <Progress
            value={Math.min(100, Math.max(0, linha.percentual))}
            className={cn(
              'h-2',
              linha.sinal === 'acima' && '[&>div]:bg-green-500',
              linha.sinal === 'abaixo' && '[&>div]:bg-red-500',
            )}
            aria-label={`${linha.titulo}: ${fmtPct(linha.percentual)} da meta atingido`}
          />
          <div className={cn('text-xs font-semibold flex items-center gap-1', corSinal)}>
            <ArrowUpRight className={cn('h-3 w-3', linha.sinal === 'abaixo' && 'rotate-90')} />
            {fmtPct(linha.percentual)} da meta — {situacao}
          </div>
        </div>
      )}
    </div>
  )
}
