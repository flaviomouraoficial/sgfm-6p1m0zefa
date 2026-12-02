import { useEffect, useMemo, useState } from 'react'
import { pb } from '@/lib/pocketbase/client'
import { listarFunis, listarMotivosPerda } from '@/services/crmFunis'
import type { CrmFunil, CrmMotivoPerda } from '@/services/crmFunis'
import { formatCurrency } from '@/lib/utils'
import { Link } from 'react-router-dom'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { BarChart3, Clock, DollarSign, Target, AlertTriangle } from 'lucide-react'
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  ResponsiveContainer,
  LabelList,
  Cell,
} from 'recharts'

// Cálculos do painel comercial: dados crus → métricas. Separado do componente
// para ficar pequeno e testável.

interface DealCru {
  id: string
  title: string
  clientName: string
  value: number
  stage: string
  created: string
  funil_id: string
  etapa_id: string
  motivo_perda_id: string
  fechado_em: string
}

const corEtapas: Record<string, string> = {
  prospeccao: '#94a3b8',
  reuniao: '#3b82f6',
  proposta: '#f59e0b',
  negociacao: '#8b5cf6',
  fechamento: '#10b981',
  won: 'hsl(var(--primary))',
  lost: 'hsl(var(--destructive))',
}

function calcularPainel(deals: DealCru[], etapas: { id: string; label: string }[]) {
  const total = deals.length
  const ganhos = deals.filter((d) => (d.etapa_id || d.stage) === 'won').length
  const perdidos = deals.filter((d) => (d.etapa_id || d.stage) === 'lost').length
  const abertos = total - ganhos - perdidos

  // Ciclo médio: ganhos e perdidos têm data de fechamento
  const diasCiclo = deals
    .filter((d) => d.fechado_em)
    .map((d) => {
      const t1 = new Date(d.fechado_em).getTime()
      const t0 = new Date(d.created).getTime()
      return Math.max(0, Math.round((t1 - t0) / 86400000))
    })
  const cicloMedio = diasCiclo.length
    ? Math.round(diasCiclo.reduce((a, b) => a + b, 0) / diasCiclo.length)
    : 0

  const valorGanhos = deals
    .filter((d) => (d.etapa_id || d.stage) === 'won')
    .reduce((acc, d) => acc + (Number(d.value) || 0), 0)
  const ticketMedio = ganhos > 0 ? valorGanhos / ganhos : 0

  // Conversão por etapa (contagem de deals que passaram por ela hoje)
  const porEtapa = etapas.map((etapa) => {
    const qtd = deals.filter((d) => (d.etapa_id || d.stage) === etapa.id).length
    return {
      etapa: etapa.label,
      id: etapa.id,
      qtd,
      conversao: total > 0 ? Math.round((qtd / total) * 100) : 0,
    }
  })

  return { total, ganhos, perdidos, abertos, cicloMedio, ticketMedio, valorGanhos, porEtapa }
}

type PainelMtr = ReturnType<typeof calcularPainel>

function KpiCard({
  titulo,
  valor,
  detalhe,
  icone: Icone,
}: {
  titulo: string
  valor: string
  detalhe?: string
  icone: typeof DollarSign
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{titulo}</CardTitle>
        <Icone className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{valor}</div>
        {detalhe && <p className="text-xs text-muted-foreground mt-1">{detalhe}</p>}
      </CardContent>
    </Card>
  )
}

export default function PainelComercial() {
  const [funis, setFunis] = useState<CrmFunil[]>([])
  const [motivos, setMotivos] = useState<CrmMotivoPerda[]>([])
  const [funilId, setFunilId] = useState('')
  const [deals, setDeals] = useState<DealCru[]>([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')

  useEffect(() => {
    let vivo = true
    Promise.all([listarFunis(), listarMotivosPerda()])
      .then(([fs, ms]) => {
        if (!vivo) return
        setFunis(fs)
        setMotivos(ms)
        setFunilId((atual) => atual || fs[0]?.id || '')
      })
      .catch(() => vivo && setErro('Não foi possível carregar os funis.'))
    pb.collection('v1_deals')
      .getFullList({ requestKey: null, sort: '-created' })
      .then((recs: any[]) => {
        if (!vivo) return
        setDeals(
          recs.map((r) => ({
            id: r.id,
            title: r.title || '',
            clientName: r.clientName || '',
            value: Number(r.value) || 0,
            stage: r.stage || '',
            created: r.created || '',
            funil_id: r.funil_id || '',
            etapa_id: r.etapa_id || '',
            motivo_perda_id: r.motivo_perda_id || '',
            fechado_em: r.fechado_em || '',
          })),
        )
      })
      .catch(() => vivo && setErro('Não foi possível carregar os negócios.'))
      .finally(() => vivo && setCarregando(false))
    return () => {
      vivo = false
    }
  }, [])

  const funil = useMemo(() => funis.find((f) => f.id === funilId) || null, [funis, funilId])

  const etapasDoFunil = useMemo(() => {
    if (!funil || funil.etapas.length === 0) return []
    return [
      ...funil.etapas,
      { id: 'won', label: 'Ganho' },
      { id: 'lost', label: 'Perdido' },
    ]
  }, [funil])

  const dealsDoFunil = useMemo(() => {
    if (!funil) return []
    const isB2b = funil.tipo === 'b2b'
    if (isB2b) return deals.filter((d) => !d.funil_id || d.funil_id === funil.id)
    return deals.filter((d) => d.funil_id === funil.id)
  }, [deals, funil])

  const painel = useMemo(
    () => calcularPainel(dealsDoFunil, etapasDoFunil),
    [dealsDoFunil, etapasDoFunil],
  )

  const perdasPorMotivo = useMemo(() => {
    const perdidos = dealsDoFunil.filter((d) => (d.etapa_id || d.stage) === 'lost')
    const contagem = new Map<string, number>()
    for (const d of perdidos) {
      const m = d.motivo_perda_id || '(sem motivo)'
      contagem.set(m, (contagem.get(m) || 0) + 1)
    }
    return Array.from(contagem.entries()).map(([id, qtd]) => {
      const motivo = motivos.find((m) => m.id === id)
      return { nome: motivo ? motivo.nome : id === '(sem motivo)' ? 'Sem motivo' : id, qtd }
    })
  }, [dealsDoFunil, motivos])

  const dadosGraficoPerdas = perdasPorMotivo.map((m) => ({ ...m }))
  const COR_PERDAS = '#ef4444'

  if (erro) {
    return (
      <div className="p-6">
        <Card className="border-destructive">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-5 w-5" aria-hidden="true" /> Erro ao carregar o painel
            </CardTitle>
            <CardDescription>{erro}</CardDescription>
          </CardHeader>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-6 p-6 animate-fade-in-up">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-accent">Painel Comercial</h1>
          <p className="text-muted-foreground mt-1">
            Conversão, ciclo, ticket e perdas do funil selecionado.
          </p>
        </div>
        <select
          value={funilId}
          onChange={(e) => setFunilId(e.target.value)}
          aria-label="Funil analisado"
          className="h-10 rounded-md border border-input bg-background px-3 py-2 text-sm"
        >
          {funis.map((f) => (
            <option key={f.id} value={f.id}>
              {f.nome}
            </option>
          ))}
        </select>
      </div>

      {carregando ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard
              titulo="Ganhos"
              valor={String(painel.ganhos)}
              detalhe={`${painel.abertos} em aberto`}
              icone={Target}
            />
            <KpiCard
              titulo="Perdidos"
              valor={String(painel.perdidos)}
              detalhe={
                painel.total > 0
                  ? `${Math.round((painel.perdidos / painel.total) * 100)}% do funil`
                  : '—'
              }
              icone={AlertTriangle}
            />
            <KpiCard
              titulo="Ciclo médio"
              valor={painel.cicloMedio > 0 ? `${painel.cicloMedio} dias` : '—'}
              detalhe="Da criação ao fechamento"
              icone={Clock}
            />
            <KpiCard
              titulo="Ticket médio"
              valor={
                painel.ticketMedio > 0 ? formatCurrency(painel.ticketMedio) : '—'
              }
              detalhe="Negócios ganhos"
              icone={DollarSign}
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5" aria-hidden="true" /> Conversão por etapa
                </CardTitle>
                <CardDescription>
                  Distribuição dos negócios do funil {funil?.nome || ''} em cada etapa.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {etapasDoFunil.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    Este funil não tem etapas configuradas.
                  </p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Etapa</TableHead>
                        <TableHead className="text-right">Negócios</TableHead>
                        <TableHead className="text-right">% do funil</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {painel.porEtapa.map((e) => (
                        <TableRow key={e.id}>
                          <TableCell className="flex items-center gap-2">
                            <span
                              className="h-3 w-3 rounded-full shrink-0"
                              style={{ backgroundColor: corEtapas[e.id] || '#94a3b8' }}
                              aria-hidden="true"
                            />
                            {e.etapa}
                          </TableCell>
                          <TableCell className="text-right">{e.qtd}</TableCell>
                          <TableCell className="text-right">{e.conversao}%</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Perdas por motivo</CardTitle>
                <CardDescription>
                  Por que os negócios deste funil foram perdidos.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {dadosGraficoPerdas.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    Nenhuma perda registrada neste funil ainda.
                  </p>
                ) : (
                  <ChartContainer
                    config={{ qtd: { label: 'Perdidos', color: COR_PERDAS } }}
                    className="h-[260px] w-full"
                  >
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        layout="vertical"
                        data={dadosGraficoPerdas}
                        margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                        <XAxis type="number" hide />
                        <YAxis
                          dataKey="nome"
                          type="category"
                          width={140}
                          axisLine={false}
                          tickLine={false}
                          tick={{ fontSize: 12 }}
                        />
                        <ChartTooltip
                          cursor={{ fill: 'transparent' }}
                          content={<ChartTooltipContent />}
                        />
                        <Bar dataKey="qtd" radius={[0, 4, 4, 0]} fill={COR_PERDAS}>
                          <LabelList dataKey="qtd" position="right" />
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </ChartContainer>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span>
              {painel.total} negócios no funil · {formatCurrency(painel.valorGanhos)} em ganhos
            </span>
            <Link to="/admin/funil" className="text-primary hover:underline">
              Abrir o CRM →
            </Link>
          </div>
        </>
      )}
    </div>
  )
}
