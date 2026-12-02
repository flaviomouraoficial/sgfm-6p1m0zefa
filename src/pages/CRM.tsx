import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Deal } from '@/lib/types'
import { formatCurrency } from '@/lib/utils'
import { useMainStore } from '@/stores/main'
import { useToast } from '@/hooks/use-toast'
import {
  listarFunis,
  listarMotivosPerda,
  funilB2b,
  type CrmFunil,
  type CrmMotivoPerda,
} from '@/services/crmFunis'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Plus,
  FileText,
  ExternalLink,
  RefreshCw,
  Edit,
  Trash2,
  FilterX,
  PieChart,
  LayoutGrid,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  Cell,
  LabelList,
} from 'recharts'
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

// Etapas legadas do funil B2B, para deals antigos sem funil_id.
const STAGES_LEGADO = [
  { id: 'lead', label: 'Leads', color: 'border-slate-400', hex: '#94a3b8' },
  { id: 'contact', label: 'Contato Feito', color: 'border-blue-500', hex: '#3b82f6' },
  { id: 'proposal', label: 'Proposta', color: 'border-amber-500', hex: '#f59e0b' },
  { id: 'won', label: 'Ganho', color: 'border-primary', hex: 'hsl(var(--primary))' },
  { id: 'lost', label: 'Perdido', color: 'border-destructive', hex: 'hsl(var(--destructive))' },
] as const

export default function CRM() {
  const { toast } = useToast()
  const {
    proposals: allProposals,
    deals: allDeals,
    addDeal,
    updateDeal,
    removeDeal,
    isSyncing,
    selectedEmpresaId,
  } = useMainStore()

  const [funis, setFunis] = useState<CrmFunil[]>([])
  const [motivosPerda, setMotivosPerda] = useState<CrmMotivoPerda[]>([])
  const [funilId, setFunilId] = useState<string>('')
  const [perdaDeal, setPerdaDeal] = useState<Deal | null>(null)
  const [motivoPerdaId, setMotivoPerdaId] = useState<string>('')

  useEffect(() => {
    let vivo = true
    Promise.all([listarFunis(), listarMotivosPerda()]).then(([fs, ms]) => {
      if (!vivo) return
      setFunis(fs)
      setMotivosPerda(ms)
      const b2b = funilB2b(fs)
      setFunilId((atual) => atual || b2b?.id || fs[0]?.id || '')
    })
    return () => {
      vivo = false
    }
  }, [])

  const funil = useMemo(() => funis.find((f) => f.id === funilId) || null, [funis, funilId])
  const eFunilB2b = funil?.tipo === 'b2b'

  // Etapas exibidas: as do funil ativo; no B2B, deals legados aparecem nas
  // colunas legadas adicionais (Ganho/Perdido etc.) mapeadas para as novas.
  const etapas = useMemo(() => {
    if (funil && funil.etapas.length > 0) {
      // Sempre acrescenta as colunas de resultado (Ganho/Perdido) depois das
      // etapas configuradas; deals legados do B2B entram pelas etapas mapeadas.
      return [
        ...funil.etapas,
        { id: 'won', label: 'Ganho', color: 'hsl(var(--primary))' },
        { id: 'lost', label: 'Perdido', color: 'hsl(var(--destructive))' },
      ]
    }
    return STAGES_LEGADO.map((s) => ({ id: s.id, label: s.label, color: s.hex }))
  }, [funil])

  const proposals = allProposals.filter((p: any) => {
    if (
      selectedEmpresaId &&
      selectedEmpresaId !== 'todas' &&
      p.empresa_id &&
      p.empresa_id !== selectedEmpresaId
    ) {
      return false
    }
    return true
  })

  const deals = allDeals.filter((d: any) => {
    if (
      selectedEmpresaId &&
      selectedEmpresaId !== 'todas' &&
      d.empresa_id &&
      d.empresa_id !== selectedEmpresaId
    ) {
      return false
    }
    return true
  })

  // Deals do funil ativo: os marcados com funil_id; no B2B, também os legados
  // sem funil_id (comportamento preservado do funil antigo).
  const dealsDoFunil = useMemo(() => {
    if (!funil) return []
    if (eFunilB2b) {
      return deals.filter((d: any) => !d.funil_id || d.funil_id === funil.id)
    }
    return deals.filter((d: any) => d.funil_id === funil.id)
  }, [deals, funil, eFunilB2b])

  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [selectedDeal, setSelectedDeal] = useState<Deal | null>(null)
  const [dealToDelete, setDealToDelete] = useState<Deal | null>(null)
  const [formData, setFormData] = useState({
    title: '',
    clientName: '',
    value: 0,
    stage: 'lead' as string,
    phone: '',
    email: '',
    notes: '',
  })

  const [searchParams, setSearchParams] = useSearchParams()
  const activeTab = searchParams.get('tab') || 'kanban'
  const filteredStage = searchParams.get('stage') || null

  const setActiveTab = (v: string) => {
    setSearchParams(
      (prev) => {
        prev.set('tab', v)
        return prev
      },
      { replace: true },
    )
  }

  const setFilteredStage = (v: string | null) => {
    setSearchParams(
      (prev) => {
        if (v) prev.set('stage', v)
        else prev.delete('stage')
        return prev
      },
      { replace: true },
    )
  }

  const chartData = etapas.map((stage) => {
    const stageDeals = dealsDoFunil.filter((d) => etapaDe(d) === stage.id)
    const count = stageDeals.length
    const value = stageDeals.reduce((acc, d) => acc + (d.value || 0), 0)
    return {
      name: stage.label,
      id: stage.id,
      count,
      value,
      color: stage.color,
    }
  })

  // Resolve a coluna do kanban em que o deal aparece: etapa_id nova quando
  // existir; senão o mapeamento do stage legado (B2B) ou o stage puro.
  const etapaDe = (d: any): string => {
    if (d.etapa_id) {
      // "won"/"lost" podem vir gravados como resultado, não como etapa do funil
      if (etapas.some((e) => e.id === d.etapa_id)) return d.etapa_id
      gt
    }
    const stage = d.stage || 'lead'
    if (eFunilB2b || !funil) {
      const mapa: Record<string, string> = {
        lead: 'prospeccao',
        contact: 'reuniao',
        proposal: 'proposta',
        negotiation: 'negociacao',
        won: 'won',
        lost: 'lost',
      }
      return mapa[stage] || stage
    }
    return stage
  }

  const handleStageClick = (stageId: string) => {
    setFilteredStage(stageId)
    setActiveTab('kanban')
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      if (selectedDeal) {
        await updateDeal(selectedDeal.id, formData)
        toast({ title: 'Sucesso', description: 'Negócio atualizado.' })
      } else {
        await addDeal({
          ...formData,
          funil_id: funil?.id,
          etapa_id: formData.stage,
        })
        toast({ title: 'Sucesso', description: 'Negócio criado.' })
      }
      setIsDialogOpen(false)
    } catch (err) {
      toast({ title: 'Erro', description: 'Falha ao salvar no servidor.', variant: 'destructive' })
    }
  }

  const openDeal = (deal?: Deal) => {
    if (deal) {
      setSelectedDeal(deal)
      setFormData({
        title: deal.title,
        clientName: deal.clientName,
        value: deal.value,
        stage: (deal as any).etapa_id || deal.stage,
        phone: deal.phone || '',
        email: deal.email || '',
        notes: deal.notes || '',
      })
    } else {
      setSelectedDeal(null)
      setFormData({
        title: '',
        clientName: '',
        value: 0,
        stage: etapas[0]?.id || 'lead',
        phone: '',
        email: '',
        notes: '',
      })
    }
    setIsDialogOpen(true)
  }

  const confirmDeleteDeal = async () => {
    if (dealToDelete) {
      try {
        await removeDeal(dealToDelete.id)
        toast({ title: 'Excluído', description: 'Negócio removido com sucesso.' })
        setIsDialogOpen(false)
        setDealToDelete(null)
      } catch (err) {
        toast({ title: 'Erro', description: 'Falha ao excluir.', variant: 'destructive' })
      }
    }
  }

  // Marca o negócio como perdido, exigindo um motivo do catálogo.
  const confirmarPerda = async () => {
    if (!perdaDeal || !motivoPerdaId) return
    try {
      await updateDeal(perdaDeal.id, {
        stage: 'lost',
        etapa_id: 'lost',
        motivo_perda_id: motivoPerdaId,
        fechado_em: new Date().toISOString(),
      } as any)
      toast({ title: 'Negócio perdido', description: 'Motivo registrado.' })
      setPerdaDeal(null)
      setMotivoPerdaId('')
    } catch (err) {
      toast({
        title: 'Erro',
        description: 'Falha ao registrar a perda.',
        variant: 'destructive',
      })
    }
  }

  // Marca como ganho (fecha o negócio com data).
  const marcarGanho = async (deal: Deal) => {
    try {
      await updateDeal(deal.id, {
        stage: 'won',
        etapa_id: 'won',
        fechado_em: new Date().toISOString(),
      } as any)
      toast({ title: 'Negócio ganho', description: 'Fechamento registrado.' })
    } catch (err) {
      toast({
        title: 'Erro',
        description: 'Falha ao registrar o ganho.',
        variant: 'destructive',
      })
    }
  }

  return (
    <div className="space-y-6 h-[calc(100vh-8rem)] flex flex-col animate-fade-in-up">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shrink-0">
        <div>
          <h1 className="text-3xl font-bold text-accent">Funil de Vendas</h1>
          <p className="text-muted-foreground mt-1">Gerencie suas oportunidades de consultoria.</p>
        </div>
        <div className="flex gap-2">
          <Select value={funilId} onValueChange={setFunilId}>
            <SelectTrigger className="w-[220px] bg-white" aria-label="Funil ativo">
              <SelectValue placeholder="Funil" />
            </SelectTrigger>
            <SelectContent>
              {funis.map((f) => (
                <SelectItem key={f.id} value={f.id}>
                  {f.nome}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {filteredStage && (
            <Button
              variant="outline"
              onClick={() => setFilteredStage(null)}
              className="text-muted-foreground bg-white"
            >
              <FilterX className="mr-2 h-4 w-4" /> Limpar Filtro
            </Button>
          )}
          <Button onClick={() => openDeal()} className="bg-primary hover:bg-secondary">
            <Plus className="mr-2 h-4 w-4" /> Novo Negócio
          </Button>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col min-h-0">
        <div className="flex justify-between items-center mb-4 shrink-0">
          <TabsList>
            <TabsTrigger value="kanban" className="flex items-center gap-2">
              <LayoutGrid className="w-4 h-4" /> Kanban
            </TabsTrigger>
            <TabsTrigger value="dashboard" className="flex items-center gap-2">
              <PieChart className="w-4 h-4" /> Dashboard de Funil
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="dashboard" className="flex-1 overflow-y-auto m-0 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Oportunidades por Estágio</CardTitle>
                <CardDescription>
                  Quantidade de negócios em cada fase do funil {funil ? funil.nome : ''}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ChartContainer
                  config={{ count: { label: 'Quantidade', color: 'hsl(var(--primary))' } }}
                  className="h-[320px] w-full"
                >
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      layout="vertical"
                      data={chartData}
                      margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        horizontal={true}
                        vertical={true}
                        opacity={0.2}
                      />
                      <XAxis type="number" hide />
                      <YAxis
                        dataKey="name"
                        type="category"
                        width={110}
                        axisLine={false}
                        tickLine={false}
                        tick={{ fontSize: 12 }}
                      />
                      <ChartTooltip
                        cursor={{ fill: 'transparent' }}
                        content={<ChartTooltipContent />}
                      />
                      <Bar
                        dataKey="count"
                        radius={[0, 4, 4, 0]}
                        className="cursor-pointer"
                        onClick={(data: any) => data && data.id && handleStageClick(data.id)}
                      >
                        {chartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                        <LabelList dataKey="count" position="right" />
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </ChartContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Valor Projetado por Estágio</CardTitle>
                <CardDescription>Total financeiro (R$) em cada fase do funil</CardDescription>
              </CardHeader>
              <CardContent>
                <ChartContainer
                  config={{ value: { label: 'Valor', color: 'hsl(var(--primary))' } }}
                  className="h-[320px] w-full"
                >
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={chartData}
                      margin={{ top: 20, right: 20, left: 20, bottom: 30 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.2} />
                      <XAxis
                        dataKey="name"
                        axisLine={false}
                        tickLine={false}
                        tick={{ fontSize: 12 }}
                        angle={-45}
                        textAnchor="end"
                      />
                      <YAxis hide />
                      <ChartTooltip
                        cursor={{ fill: 'transparent' }}
                        content={
                          <ChartTooltipContent
                            formatter={(value) => formatCurrency(value as number)}
                          />
                        }
                      />
                      <Bar
                        dataKey="value"
                        radius={[4, 4, 0, 0]}
                        className="cursor-pointer"
                        onClick={(data: any) => data && data.id && handleStageClick(data.id)}
                      >
                        {chartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                        <LabelList
                          dataKey="value"
                          position="top"
                          formatter={(val: number) => formatCurrency(val)}
                          style={{ fontSize: '10px' }}
                        />
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </ChartContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent
          value="kanban"
          className="flex-1 overflow-x-auto overflow-y-hidden m-0 data-[state=active]:flex flex-col"
        >
          <div className="flex gap-4 h-full min-w-max pb-4 flex-1">
            {etapas
              .filter((s) => !filteredStage || s.id === filteredStage)
              .map((stage) => (
                <div
                  key={stage.id}
                  className={cn(
                    'flex flex-col bg-muted/40 rounded-lg p-3 shrink-0 border-t-4 shadow-sm',
                    filteredStage ? 'w-full max-w-3xl' : 'w-72',
                  )}
                  style={{ borderTopColor: stage.color }}
                >
                  <h3 className="font-semibold text-foreground uppercase text-sm mb-3 flex justify-between items-center">
                    {stage.label}
                    <Badge
                      variant="secondary"
                      className="text-xs bg-white shadow-sm border border-border"
                    >
                      {dealsDoFunil.filter((d) => etapaDe(d) === stage.id).length}
                    </Badge>
                  </h3>
                  <div className="flex-1 overflow-y-auto space-y-3 pr-1">
                    {dealsDoFunil
                      .filter((d) => etapaDe(d) === stage.id)
                      .map((deal) => {
                        const dealProposals = proposals.filter((p) => p.leadId === deal.id)
                        return (
                          <Card
                            key={deal.id}
                            className="cursor-pointer hover:border-primary hover:shadow-md transition-all duration-200 shadow-sm group relative bg-card"
                            onClick={() => openDeal(deal)}
                          >
                            <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100">
                              {(deal as any).etapa_id !== 'won' && etapaDe(deal) !== 'won' && (
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7 bg-background/80 hover:bg-muted hover:text-primary"
                                  aria-label={`Marcar ${deal.title} como ganho`}
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    marcarGanho(deal)
                                  }}
                                  title="Marcar como ganho"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                </Button>
                              )}
                              {etapaDe(deal) !== 'lost' && (
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7 bg-background/80 hover:bg-destructive/10 hover:text-destructive"
                                  aria-label={`Marcar ${deal.title} como perdido`}
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    setPerdaDeal(deal)
                                    setMotivoPerdaId('')
                                  }}
                                  title="Marcar como perdido"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </Button>
                              )}
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 bg-background/80 hover:bg-muted"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  openDeal(deal)
                                }}
                                title="Editar"
                                aria-label={`Editar ${deal.title}`}
                              >
                                <Edit className="w-3.5 h-3.5" />
                              </Button>
                            </div>
                            <CardHeader className="p-3 pb-0 pr-10">
                              <CardTitle className="text-sm font-medium leading-tight">
                                {deal.title}
                              </CardTitle>
                            </CardHeader>
                            <CardContent className="p-3 pt-2">
                              <p className="text-xs text-muted-foreground">{deal.clientName}</p>
                              {(deal.value ?? 0) > 0 ? (
                                <p className="text-sm font-bold text-primary mt-1">
                                  {formatCurrency(deal.value)}
                                </p>
                              ) : (
                                <p className="text-[11px] font-medium text-muted-foreground/70 mt-1">
                                  valor na proposta
                                </p>
                              )}
                              {dealProposals.length > 0 && (
                                <div className="flex items-center gap-1.5 text-[10px] text-primary-foreground font-medium mt-2 bg-primary/90 w-max px-2 py-0.5 rounded border border-primary">
                                  <FileText className="w-3 h-3" /> {dealProposals.length} propostas
                                </div>
                              )}
                            </CardContent>
                          </Card>
                        )
                      })}
                    {dealsDoFunil.filter((d) => etapaDe(d) === stage.id).length === 0 && (
                      <div className="p-4 border-2 border-dashed rounded-lg text-center text-xs text-muted-foreground opacity-50">
                        Nenhum negócio
                      </div>
                    )}
                  </div>
                </div>
              ))}
          </div>
        </TabsContent>
      </Tabs>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[450px] overflow-y-auto max-h-[90vh]">
          <DialogHeader>
            <DialogTitle>{selectedDeal ? 'Detalhes do Negócio' : 'Novo Negócio'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <Input
              placeholder="Título da Oportunidade"
              aria-label="Título da Oportunidade"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              required
            />
            <Input
              placeholder="Nome do Cliente"
              aria-label="Nome do Cliente"
              value={formData.clientName}
              onChange={(e) => setFormData({ ...formData, clientName: e.target.value })}
              required
            />
            <div className="grid grid-cols-2 gap-4">
              <Input
                placeholder="Telefone / WhatsApp"
                aria-label="Telefone ou WhatsApp"
                value={formData.phone || ''}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              />
              <Input
                type="email"
                placeholder="E-mail"
                aria-label="E-mail"
                value={formData.email || ''}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              />
            </div>
            {/* Valor é opcional e só faz sentido no estágio Proposta.
                A regra é: contato de prospecção nasce sem valor; o número entra
                quando o negócio vira Proposta, digitado manualmente. */}
            <div className="space-y-1.5">
              <Input
                type="number"
                min={0}
                step="0.01"
                placeholder="Valor (R$) — opcional, preencha na proposta"
                aria-label="Valor em reais"
                value={formData.value || ''}
                onChange={(e) => setFormData({ ...formData, value: Number(e.target.value) })}
              />
              {formData.value > 0 && (
                <p className="text-[11px] text-muted-foreground pl-1">
                  {formatCurrency(formData.value)}
                </p>
              )}
            </div>
            <Select
              value={formData.stage}
              onValueChange={(v: string) => setFormData({ ...formData, stage: v })}
            >
              <SelectTrigger>
                <SelectValue placeholder="Estágio" />
              </SelectTrigger>
              <SelectContent>
                {etapas.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Textarea
              placeholder="Anotações e observações..."
              aria-label="Anotações e observações"
              value={formData.notes || ''}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              className="resize-none h-24"
            />
            <div className="flex justify-between items-center w-full pt-2">
              {selectedDeal ? (
                <Button
                  type="button"
                  variant="ghost"
                  className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                  onClick={() => setDealToDelete(selectedDeal)}
                >
                  <Trash2 className="w-4 h-4 mr-2" /> Excluir
                </Button>
              ) : (
                <div></div>
              )}
              <Button type="submit" disabled={isSyncing} className={!selectedDeal ? 'w-full' : ''}>
                {isSyncing && <RefreshCw className="w-4 h-4 mr-2 animate-spin" />}
                Salvar Negócio
              </Button>
            </div>
          </form>

          {selectedDeal && (
            <div className="pt-4 mt-4 border-t border-border/50 animate-in fade-in">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-semibold flex items-center">
                  <FileText className="w-4 h-4 mr-1.5 text-primary" /> Propostas Vinculadas
                </span>
                <Button
                  asChild
                  size="sm"
                  variant="outline"
                  className="h-8 text-xs border-primary text-primary hover:bg-primary/10"
                >
                  <Link to={`/admin/propostas?leadId=${selectedDeal.id}`}>
                    Criar Nova <ExternalLink className="w-3 h-3 ml-1" />
                  </Link>
                </Button>
              </div>
              <div className="space-y-2 max-h-32 overflow-y-auto pr-1">
                {proposals
                  .filter((p) => p.leadId === selectedDeal.id)
                  .map((p) => (
                    <div
                      key={p.id}
                      className="flex justify-between items-center p-2.5 bg-muted/30 rounded-md border text-xs"
                    >
                      <span className="font-medium truncate pr-2">{p.title}</span>
                      <Badge variant="secondary" className="text-[9px] shrink-0 font-normal">
                        {p.status}
                      </Badge>
                    </div>
                  ))}
                {proposals.filter((p) => p.leadId === selectedDeal.id).length === 0 && (
                  <p className="text-xs text-muted-foreground italic text-center py-2 bg-muted/20 rounded">
                    Nenhuma proposta vinculada a este negócio.
                  </p>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Diálogo de perda: exige motivo do catálogo */}
      <Dialog
        open={!!perdaDeal}
        onOpenChange={(open) => {
          if (!open) {
            setPerdaDeal(null)
            setMotivoPerdaId('')
          }
        }}
      >
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>Registrar perda</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Por que o negócio{' '}
            <span className="font-medium text-foreground">{perdaDeal?.title}</span> foi perdido?
          </p>
          <Select value={motivoPerdaId} onValueChange={setMotivoPerdaId}>
            <SelectTrigger aria-label="Motivo da perda">
              <SelectValue placeholder="Selecione o motivo" />
            </SelectTrigger>
            <SelectContent>
              {motivosPerda
                .filter((m) => m.ativo)
                .map((m) => (
                  <SelectItem key={m.id} value={m.id}>
                    {m.nome}
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="outline"
              onClick={() => {
                setPerdaDeal(null)
                setMotivoPerdaId('')
              }}
            >
              Cancelar
            </Button>
            <Button variant="destructive" disabled={!motivoPerdaId} onClick={confirmarPerda}>
              Registrar perda
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!dealToDelete} onOpenChange={(open) => !open && setDealToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir Negócio?</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir o negócio "{dealToDelete?.title}"? As propostas
              vinculadas a ele ficarão órfãs. Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDeleteDeal}
              className="bg-destructive hover:bg-destructive/90 text-destructive-foreground"
            >
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
