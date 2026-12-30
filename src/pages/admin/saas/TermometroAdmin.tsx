// Painel admin do Termômetro da Liderança — lista, relatórios agregados,
// edição, exclusão e copiar link (/termometro). Segue o padrão da casa
// (shadcn/tailwind, coleção v1_termometro_respostas, regras admin).
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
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
import { Badge } from '@/components/ui/badge'
import { CopiarLinkButton } from '@/components/CopiarLinkButton'
import { VerPdfRespostaDialog } from '@/components/termometro/VerPdfRespostaDialog'
import { useToast } from '@/hooks/use-toast'
import { termometroService, type TermometroRegistro } from '@/services/termometro'
import {
  BLOCKS,
  BAND_INFO,
  computeScores,
  maskPhone,
  chaveResposta,
  TL_NAVY,
  TL_ORANGE,
} from '@/lib/termometro-data'
import LogoTermometro from '@/components/LogoTermometro'
import { cn } from '@/lib/utils'

const POR_PAGINA = 20

function faixaBadge(classe: string) {
  if (classe.includes('alerta')) return 'destructive'
  if (classe.includes('aquecimento')) return 'secondary'
  if (classe.includes('alta')) return 'default'
  return 'outline'
}

function dataBR(iso?: string) {
  if (!iso) return '—'
  const d = new Date(iso)
  if (isNaN(d.getTime())) return '—'
  return (
    d.toLocaleDateString('pt-BR') +
    ' ' +
    d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
  )
}

export default function TermometroAdminPage() {
  const { toast } = useToast()
  const [registros, setRegistros] = useState<TermometroRegistro[]>([])
  const [total, setTotal] = useState(0)
  const [pagina, setPagina] = useState(1)
  const [busca, setBusca] = useState('')
  const [buscaAplicada, setBuscaAplicada] = useState('')
  const [carregando, setCarregando] = useState(true)
  const [agregados, setAgregados] = useState<TermometroRegistro[]>([])

  const [emEdicao, setEmEdicao] = useState<TermometroRegistro | null>(null)
  const [form, setForm] = useState({
    nome: '',
    email: '',
    whatsapp: '',
    segmento: '',
    avaliacao: {} as Record<string, number>,
  })
  const [salvando, setSalvando] = useState(false)
  const [paraExcluir, setParaExcluir] = useState<TermometroRegistro | null>(null)
  const [excluindo, setExcluindo] = useState(false)
  const [paraVerPdf, setParaVerPdf] = useState<TermometroRegistro | null>(null)

  const carregar = useCallback(async () => {
    setCarregando(true)
    try {
      const res = await termometroService.listar(pagina, POR_PAGINA, buscaAplicada)
      setRegistros(res.itens)
      setTotal(res.total)
    } catch {
      toast({
        title: 'Erro',
        description: 'Falha ao carregar as respostas.',
        variant: 'destructive',
      })
    } finally {
      setCarregando(false)
    }
  }, [pagina, buscaAplicada, toast])

  // Agregados: busca todas as respostas (sem filtro) para média/faixas/blocos.
  const carregarAgregados = useCallback(async () => {
    try {
      const acumulado: TermometroRegistro[] = []
      let paginaAtual = 1
      for (;;) {
        const res = await termometroService.listar(paginaAtual, 200, '')
        acumulado.push(...res.itens)
        if (paginaAtual >= res.totalPaginas) break
        paginaAtual++
      }
      setAgregados(acumulado)
    } catch {
      /* agregados ficam vazios; lista segue funcionando */
    }
  }, [])

  useEffect(() => {
    carregar()
  }, [carregar])

  useEffect(() => {
    carregarAgregados()
  }, [carregarAgregados])

  const totalPaginas = Math.max(1, Math.ceil(total / POR_PAGINA))

  const agreg = useMemo(() => {
    if (!agregados.length) return null
    const n = agregados.length
    const mediaGeral = Math.round(agregados.reduce((a, r) => a + (r.pontuacaoFinal || 0), 0) / n)
    const faixas = BAND_INFO.map((b) => ({
      name: b.name,
      count: agregados.filter((r) => r.classificacao === b.name).length,
    }))
    const porBloco = BLOCKS.map((b, bi) => {
      const vals: number[] = []
      agregados.forEach((r) => {
        b.statements.forEach((_, si) => {
          const v = r.avaliacao?.[chaveResposta(bi, si)]
          if (v !== undefined) vals.push(v)
        })
      })
      const avg = vals.length ? vals.reduce((a, c) => a + c, 0) / vals.length : 0
      return {
        name: b.name,
        short: b.short,
        pct: vals.length ? Math.round(((avg - 1) / 4) * 100) : 0,
      }
    })
    // Segmento mais comum (não vazio)
    const contagem: Record<string, number> = {}
    agregados.forEach((r) => {
      const s = (r.segmento || '').trim().toLowerCase()
      if (s) contagem[s] = (contagem[s] || 0) + 1
    })
    const segmentoComum = Object.entries(contagem).sort((a, b) => b[1] - a[1])[0] || null
    return { n, mediaGeral, faixas, porBloco, segmentoComum }
  }, [agregados])

  function abrirEdicao(r: TermometroRegistro) {
    setEmEdicao(r)
    setForm({
      nome: r.nome || '',
      email: r.email || '',
      whatsapp: r.whatsapp || '',
      segmento: r.segmento || '',
      avaliacao: { ...(r.avaliacao || {}) },
    })
  }

  async function salvarEdicao() {
    if (!emEdicao) return
    setSalvando(true)
    try {
      const s = computeScores(form.avaliacao)
      await termometroService.salvar({
        id: emEdicao.id,
        nome: form.nome,
        email: form.email,
        whatsapp: form.whatsapp,
        segmento: form.segmento,
        avaliacao: form.avaliacao,
        pontuacaoFinal: s.overall,
        classificacao: s.band.name,
        pontuacaoBlocos: s.blockScores,
      })
      toast({ title: 'Salvo', description: 'Resposta atualizada e pontuação recalculada.' })
      setEmEdicao(null)
      await carregar()
      await carregarAgregados()
    } catch {
      toast({ title: 'Erro', description: 'Falha ao salvar a resposta.', variant: 'destructive' })
    } finally {
      setSalvando(false)
    }
  }

  async function confirmarExclusao() {
    if (!paraExcluir) return
    setExcluindo(true)
    try {
      await termometroService.excluir(paraExcluir.id)
      toast({ title: 'Excluído', description: 'Resposta removida com sucesso.' })
      setParaExcluir(null)
      await carregar()
      await carregarAgregados()
    } catch {
      toast({ title: 'Erro', description: 'Falha ao excluir a resposta.', variant: 'destructive' })
    } finally {
      setExcluindo(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-4">
          <LogoTermometro size={44} />
          <div>
            <h1 className="sr-only">Termômetro da Liderança</h1>
            <p className="text-sm text-muted-foreground">
              Respostas do diagnóstico público <span className="font-mono">/termometro</span>.
            </p>
          </div>
        </div>
        <CopiarLinkButton caminho="/termometro" label="Copiar link" />
      </div>

      {/* Relatórios agregados */}
      <Card>
        <CardHeader>
          <CardTitle>Relatórios agregados</CardTitle>
          <CardDescription>Com base em {agreg?.n ?? 0} resposta(s) gravada(s).</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {!agreg ? (
            <p className="text-sm text-muted-foreground">
              Nenhuma resposta gravada ainda. As métricas aparecem quando houver registros.
            </p>
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-lg border p-4">
                  <div className="text-xs text-muted-foreground">Respostas</div>
                  <div className="text-2xl font-bold">{agreg.n}</div>
                </div>
                <div className="rounded-lg border p-4">
                  <div className="text-xs text-muted-foreground">Média geral</div>
                  <div className="text-2xl font-bold" style={{ color: TL_NAVY }}>
                    {agreg.mediaGeral}
                  </div>
                  <div className="text-xs text-muted-foreground">de 0 a 100</div>
                </div>
                <div className="rounded-lg border p-4">
                  <div className="text-xs text-muted-foreground">
                    Leitura por segmento mais comum
                  </div>
                  <div className="text-sm font-semibold mt-1">
                    {agreg.segmentoComum ? agreg.segmentoComum[0] : '—'}
                  </div>
                  {agreg.segmentoComum && (
                    <div className="text-xs text-muted-foreground">
                      {agreg.segmentoComum[1]} resposta(s)
                    </div>
                  )}
                </div>
              </div>

              <div>
                <h3 className="text-sm font-semibold mb-2">
                  Distribuição por faixa de classificação
                </h3>
                <div className="space-y-2">
                  {agreg.faixas.map((f) => (
                    <div key={f.name} className="flex items-center gap-3">
                      <span className="text-xs w-56 shrink-0">{f.name}</span>
                      <div className="h-2.5 flex-1 rounded-full bg-muted overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{ width: (f.count / agreg.n) * 100 + '%', background: TL_NAVY }}
                        />
                      </div>
                      <span className="text-xs font-semibold w-16 text-right tabular-nums">
                        {f.count} ({Math.round((f.count / agreg.n) * 100)}%)
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-sm font-semibold mb-2">Média por bloco</h3>
                <div className="space-y-2">
                  {agreg.porBloco.map((b) => (
                    <div key={b.name} className="flex items-center gap-3">
                      <span className="text-xs w-56 shrink-0">{b.name}</span>
                      <div className="h-2.5 flex-1 rounded-full bg-muted overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{ width: b.pct + '%', background: TL_ORANGE }}
                        />
                      </div>
                      <span className="text-xs font-semibold w-10 text-right tabular-nums">
                        {b.pct}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Lista de respostas */}
      <Card>
        <CardHeader>
          <CardTitle>Respostas gravadas</CardTitle>
          <CardDescription>{total} registro(s) no total.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form
            className="flex gap-2 max-w-md"
            onSubmit={(e) => {
              e.preventDefault()
              setPagina(1)
              setBuscaAplicada(busca)
            }}
          >
            <Input
              type="search"
              placeholder="Buscar por nome, e-mail ou segmento…"
              aria-label="Buscar respostas"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
            />
            <Button type="submit" variant="secondary">
              Buscar
            </Button>
          </form>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="py-2 pr-3 font-semibold">Nome</th>
                  <th className="py-2 pr-3 font-semibold">E-mail</th>
                  <th className="py-2 pr-3 font-semibold">WhatsApp</th>
                  <th className="py-2 pr-3 font-semibold">Segmento</th>
                  <th className="py-2 pr-3 font-semibold text-right">Pontuação</th>
                  <th className="py-2 pr-3 font-semibold">Classificação</th>
                  <th className="py-2 pr-3 font-semibold">Data</th>
                  <th className="py-2 font-semibold text-right">Ações</th>
                </tr>
              </thead>
              <tbody>
                {carregando ? (
                  <tr>
                    <td colSpan={8} className="py-6 text-center text-muted-foreground">
                      Carregando…
                    </td>
                  </tr>
                ) : !registros.length ? (
                  <tr>
                    <td colSpan={8} className="py-6 text-center text-muted-foreground">
                      Nenhum registro encontrado.
                    </td>
                  </tr>
                ) : (
                  registros.map((r) => (
                    <tr key={r.id} className="border-b last:border-0">
                      <td className="py-2.5 pr-3 font-medium">{r.nome}</td>
                      <td className="py-2.5 pr-3">{r.email}</td>
                      <td className="py-2.5 pr-3">{r.whatsapp || '—'}</td>
                      <td className="py-2.5 pr-3">{r.segmento || '—'}</td>
                      <td className="py-2.5 pr-3 text-right font-semibold tabular-nums">
                        {r.pontuacaoFinal}
                      </td>
                      <td className="py-2.5 pr-3">
                        <Badge variant={faixaBadge(r.classificacao)}>{r.classificacao}</Badge>
                      </td>
                      <td className="py-2.5 pr-3 whitespace-nowrap">
                        {dataBR(r.created || r.data)}
                      </td>
                      <td className="py-2.5">
                        <div className="flex justify-end gap-1.5">
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => setParaVerPdf(r)}
                            title="Visualizar o PDF deste diagnóstico"
                          >
                            Ver PDF
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => abrirEdicao(r)}>
                            Editar
                          </Button>
                          <Button size="sm" variant="destructive" onClick={() => setParaExcluir(r)}>
                            Excluir
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {totalPaginas > 1 && (
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <span>
                Página {pagina} de {totalPaginas}
              </span>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={pagina <= 1}
                  onClick={() => setPagina((p) => p - 1)}
                >
                  Anterior
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={pagina >= totalPaginas}
                  onClick={() => setPagina((p) => p + 1)}
                >
                  Próxima
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Diálogo de edição */}
      <Dialog open={!!emEdicao} onOpenChange={(open) => !open && setEmEdicao(null)}>
        <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Editar resposta</DialogTitle>
            <DialogDescription>
              Corrija os dados e as notas. A pontuação e a classificação são recalculadas ao salvar.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="ed-nome">Nome</Label>
                <Input
                  id="ed-nome"
                  value={form.nome}
                  onChange={(e) => setForm({ ...form, nome: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ed-email">E-mail</Label>
                <Input
                  id="ed-email"
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ed-whats">WhatsApp</Label>
                <Input
                  id="ed-whats"
                  type="tel"
                  inputMode="numeric"
                  value={form.whatsapp}
                  onChange={(e) => setForm({ ...form, whatsapp: maskPhone(e.target.value) })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ed-seg">Segmento</Label>
                <Input
                  id="ed-seg"
                  value={form.segmento}
                  onChange={(e) => setForm({ ...form, segmento: e.target.value })}
                />
              </div>
            </div>

            <div>
              <h4 className="text-sm font-semibold mb-2">Notas por afirmação (1 a 5)</h4>
              <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                {BLOCKS.map((b, bi) => (
                  <div key={b.name}>
                    <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">
                      {b.name}
                    </div>
                    <div className="space-y-1.5">
                      {b.statements.map((s, si) => {
                        const k = chaveResposta(bi, si)
                        return (
                          <div key={k} className="flex items-center gap-2">
                            <span className="text-xs flex-1 leading-snug">{s}</span>
                            <select
                              aria-label={'Nota para: ' + s}
                              value={form.avaliacao[k] ?? ''}
                              onChange={(e) => {
                                const v = e.target.value === '' ? undefined : Number(e.target.value)
                                const novo = { ...form.avaliacao }
                                if (v === undefined) delete novo[k]
                                else novo[k] = v
                                setForm({ ...form, avaliacao: novo })
                              }}
                              className="h-8 w-16 shrink-0 rounded-md border bg-card px-2 text-sm"
                            >
                              <option value="">—</option>
                              {[1, 2, 3, 4, 5].map((v) => (
                                <option key={v} value={v}>
                                  {v}
                                </option>
                              ))}
                            </select>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {(() => {
              const respondidas = Object.keys(form.avaliacao).length
              const total = BLOCKS.reduce((a, b) => a + b.statements.length, 0)
              const s = computeScores(form.avaliacao)
              return (
                <div className="rounded-md border bg-muted/40 px-4 py-3 text-sm">
                  {respondidas === total ? (
                    <>
                      Nova pontuação: <strong style={{ color: TL_NAVY }}>{s.overall}</strong> —{' '}
                      {s.band.name}
                    </>
                  ) : (
                    <>
                      {respondidas} de {total} afirmações respondidas. Salvar com afirmações em
                      branco calcula a média só com as respondidas.
                    </>
                  )}
                </div>
              )
            })()}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEmEdicao(null)} disabled={salvando}>
              Cancelar
            </Button>
            <Button
              onClick={salvarEdicao}
              disabled={salvando}
              style={{ background: TL_NAVY }}
              className="text-white hover:opacity-90"
            >
              {salvando ? 'Salvando…' : 'Salvar e recalcular'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirmação de exclusão */}
      <AlertDialog open={!!paraExcluir} onOpenChange={(open) => !open && setParaExcluir(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir resposta?</AlertDialogTitle>
            <AlertDialogDescription>
              A resposta de {paraExcluir?.nome || 'participante anônimo'} será removida
              permanentemente. Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={excluindo}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className={cn('bg-destructive text-destructive-foreground hover:bg-destructive/90')}
              disabled={excluindo}
              onClick={(e) => {
                e.preventDefault()
                confirmarExclusao()
              }}
            >
              {excluindo ? 'Excluindo…' : 'Excluir'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Visualização do PDF da resposta */}
      <VerPdfRespostaDialog registro={paraVerPdf} onClose={() => setParaVerPdf(null)} />

      <p className="text-xs text-muted-foreground">
        Respostas com Bloco 6 (preparação) guardam a nota separada em{' '}
        <span className="font-mono">notaBloco6</span> e ela não entra na pontuação geral.
      </p>
    </div>
  )
}
