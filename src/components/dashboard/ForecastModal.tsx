import { useState, useEffect } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useMainStore, FinancialForecast } from '@/stores/main'
import { formatCurrencyInput, parseCurrencyInput } from '@/lib/utils'
import { getErrorMessage } from '@/lib/pocketbase/errors'
import {
  carregarMetasFinanceiras,
  salvarMetasFinanceiras,
  type MetaFinanceiraMensal,
} from '@/services/metasFinanceiras'
import { RefreshCw } from 'lucide-react'

/**
 * Metas e Previsões Financeiras — faturamento, previsões mensais de
 * receita/despesa, custo máximo e margem alvo. Persiste na coleção
 * v1_metas_financeiras (banco) e espelha o legado (settings_store /
 * forecasts_store) para não quebrar widgets antigos.
 */

const ANO = new Date().getFullYear()

export function ForecastModal({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
}) {
  const { annualRevenueTarget, setAnnualRevenueTarget, setFinancialForecasts, isSyncing } =
    useMainStore()

  const [localTarget, setLocalTarget] = useState('')
  const [localMeses, setLocalMeses] = useState<MetaFinanceiraMensal[]>([])
  const [error, setError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [carregado, setCarregado] = useState(false)

  useEffect(() => {
    if (!open) return
    let vivo = true
    setCarregado(false)
    ;(async () => {
      try {
        const metas = await carregarMetasFinanceiras(ANO)
        if (!vivo) return
        setLocalMeses(metas.meses)
        const somaMensal = metas.meses.reduce((a, m) => a + m.metaFaturamento, 0)
        setLocalTarget(
          formatCurrencyInput(
            Math.round((somaMensal > 0 ? somaMensal : annualRevenueTarget || 0) * 100).toString(),
          ),
        )
      } catch {
        if (vivo) {
          setLocalMeses(mesesVazios())
          setLocalTarget(
            formatCurrencyInput(Math.round((annualRevenueTarget || 0) * 100).toString()),
          )
        }
      } finally {
        if (vivo) setCarregado(true)
      }
    })()
    return () => {
      vivo = false
    }
  }, [open, annualRevenueTarget])

  const handleSave = async () => {
    setError(null)
    setIsSaving(true)
    try {
      // 1) Banco — fonte da verdade (sobrevive a logout/troca de dispositivo)
      await salvarMetasFinanceiras(ANO, localMeses)

      // 2) Espelho no legado (settings_store + forecasts_store) p/ widgets antigos
      const forecastsLegado: FinancialForecast[] = localMeses.map((m) => ({
        month: `${ANO}-${String(m.mes).padStart(2, '0')}`,
        expectedIncome: m.metaFaturamento,
        expectedExpense: m.metaDespesa,
      }))
      await setFinancialForecasts(forecastsLegado)
      await setAnnualRevenueTarget(parseCurrencyInput(localTarget))
      onOpenChange(false)
    } catch (err: any) {
      console.error(err)
      setError(
        getErrorMessage(err) ||
          'Falha ao salvar as metas. Verifique sua conexão e tente novamente.',
      )
    } finally {
      setIsSaving(false)
    }
  }

  const updateMes = (index: number, campo: keyof MetaFinanceiraMensal, val: string) => {
    setLocalMeses((prev) => {
      const novo = [...prev]
      if (campo === 'metaMargemPercentual') {
        // percentual aceita vírgula decimal e não usa a máscara de moeda
        const limpo = val.replace(/\./g, '').replace(',', '.')
        const p = parseFloat(limpo)
        novo[index] = { ...novo[index], [campo]: isNaN(p) ? 0 : Math.min(100, Math.max(0, p)) }
      } else {
        novo[index] = { ...novo[index], [campo]: parseCurrencyInput(val) }
      }
      return novo
    })
  }

  const totalFaturamento = localMeses.reduce((a, m) => a + m.metaFaturamento, 0)
  const totalDespesa = localMeses.reduce((a, m) => a + m.metaDespesa, 0)
  const totalCusto = localMeses.reduce((a, m) => a + m.metaCusto, 0)
  const margensDefinidas = localMeses.filter((m) => m.metaMargemPercentual > 0)
  const mediaMargem =
    margensDefinidas.length > 0
      ? margensDefinidas.reduce((a, m) => a + m.metaMargemPercentual, 0) / margensDefinidas.length
      : 0
  const margemPrevista =
    totalFaturamento > 0 ? ((totalFaturamento - totalDespesa) / totalFaturamento) * 100 : 0

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[720px] max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Metas e Previsões Financeiras ({ANO})</DialogTitle>
          <DialogDescription>
            Defina as metas do ano — elas ficam salvas na sua conta e alimentam o bloco “Metas ×
            Realizado” do Painel Gerencial.
          </DialogDescription>
        </DialogHeader>

        {error && (
          <div
            className="bg-destructive/15 text-destructive px-4 py-3 rounded-md text-sm mt-2"
            role="alert"
          >
            {error}
          </div>
        )}

        <div className="flex-1 overflow-y-auto pr-2 space-y-6 mt-2">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
            <div className="rounded-md border p-2">
              <p className="text-[11px] text-muted-foreground">Faturamento ano</p>
              <p className="text-sm font-bold">{formatBRL(totalFaturamento)}</p>
            </div>
            <div className="rounded-md border p-2">
              <p className="text-[11px] text-muted-foreground">Despesas ano</p>
              <p className="text-sm font-bold">{formatBRL(totalDespesa)}</p>
            </div>
            <div className="rounded-md border p-2">
              <p className="text-[11px] text-muted-foreground">Custos ano</p>
              <p className="text-sm font-bold">{formatBRL(totalCusto)}</p>
            </div>
            <div className="rounded-md border p-2">
              <p className="text-[11px] text-muted-foreground">Margem prevista</p>
              <p className="text-sm font-bold">
                {totalFaturamento > 0 ? `${margemPrevista.toFixed(1).replace('.', ',')}%` : '—'}
                {totalFaturamento > 0 && mediaMargem > 0 && (
                  <span
                    className={`ml-1 text-[11px] font-normal ${
                      margemPrevista >= mediaMargem ? 'text-green-600' : 'text-amber-600'
                    }`}
                  >
                    (alvo {mediaMargem.toFixed(1).replace('.', ',')}%)
                  </span>
                )}
              </p>
            </div>
            <span className="sr-only" aria-live="polite">
              {`Resumo: faturamento ${formatBRL(totalFaturamento)}, margem prevista ${margemPrevista.toFixed(1)}%`}
            </span>
          </div>

          {!carregado ? (
            <p className="text-sm text-muted-foreground py-6 text-center">Carregando metas…</p>
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-[90px_1fr_1fr_1fr_80px] gap-2 text-xs font-semibold text-muted-foreground pb-2 border-b">
                <span>Mês</span>
                <span>Faturamento</span>
                <span>Despesa</span>
                <span>Custo máx.</span>
                <span>Margem %</span>
              </div>
              {localMeses.map((m, i) => (
                <div
                  key={m.mes}
                  className="grid grid-cols-[90px_1fr_1fr_1fr_80px] gap-2 items-center"
                >
                  <span className="text-sm capitalize font-medium">{nomeMes(i + 1)}</span>
                  <CelulaMoeda
                    value={m.metaFaturamento}
                    onChange={(v) => updateMes(i, 'metaFaturamento', v)}
                    label={`Faturamento previsto de ${nomeMes(i + 1)}`}
                  />
                  <CelulaMoeda
                    value={m.metaDespesa}
                    onChange={(v) => updateMes(i, 'metaDespesa', v)}
                    label={`Despesa prevista de ${nomeMes(i + 1)}`}
                  />
                  <CelulaMoeda
                    value={m.metaCusto}
                    onChange={(v) => updateMes(i, 'metaCusto', v)}
                    label={`Custo máximo de ${nomeMes(i + 1)}`}
                  />
                  <CelulaMargem
                    value={m.metaMargemPercentual}
                    onChange={(v) => updateMes(i, 'metaMargemPercentual', v)}
                    label={`Margem alvo de ${nomeMes(i + 1)}`}
                  />
                </div>
              ))}
              <p className="text-xs text-muted-foreground">
                Deixe em branco (0) o que não quiser acompanhar. A margem prevista é calculada como
                (faturamento − despesas) ÷ faturamento.
              </p>
            </div>
          )}
        </div>

        <DialogFooter className="mt-4 shrink-0 border-t pt-4">
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isSaving}>
            Cancelar
          </Button>
          <Button onClick={handleSave} disabled={isSaving || isSyncing || !carregado}>
            {isSaving && <RefreshCw className="w-4 h-4 mr-2 animate-spin" aria-hidden="true" />}
            Salvar Metas
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function mesesVazios(): MetaFinanceiraMensal[] {
  return Array.from({ length: 12 }, (_, i) => ({
    mes: i + 1,
    metaFaturamento: 0,
    metaDespesa: 0,
    metaCusto: 0,
    metaMargemPercentual: 0,
  }))
}

function CelulaMoeda({
  value,
  onChange,
  label,
}: {
  value: number
  onChange: (v: string) => void
  label: string
}) {
  return (
    <Input
      aria-label={label}
      className="h-8 text-xs"
      inputMode="numeric"
      value={formatCurrencyInput(Math.round((value || 0) * 100).toString())}
      onChange={(e) => onChange(e.target.value)}
      placeholder="R$ 0,00"
    />
  )
}

function CelulaMargem({
  value,
  onChange,
  label,
}: {
  value: number
  onChange: (v: string) => void
  label: string
}) {
  return (
    <Input
      aria-label={label}
      className="h-8 text-xs"
      inputMode="decimal"
      value={value ? String(value).replace('.', ',') : ''}
      onChange={(e) => onChange(e.target.value)}
      placeholder="%"
    />
  )
}

function nomeMes(mes: number): string {
  return new Date(2024, mes - 1, 1).toLocaleString('pt-BR', { month: 'long' })
}

function formatBRL(v: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    maximumFractionDigits: 0,
  }).format(v)
}
