import { useState, useEffect, useCallback } from 'react'
import { useToast } from '@/hooks/use-toast'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  // eslint-disable-next-line
} from '@/components/ui/table'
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
import { Users, ClipboardList, Eye, Pencil, Download, RefreshCw, Trash2 } from 'lucide-react'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { CopiarLinkButton } from '@/components/CopiarLinkButton'
import { LogoProntidao } from '@/components/prontidao/LogoProntidao'
import { prontidaoService, ProntidaoRegistro } from '@/services/prontidao'
import { baixarPdfProntidao } from '@/lib/prontidao-pdf'
import { BLOCOS, ESCALA_LIKERT, PR_NAVY, PR_ORANGE, faixaDe } from '@/lib/prontidao-data'

const VISUALIZAR = 'visualizar'
const EDITAR = 'editar'

/** Nota 0–100 como texto inteiro (mesma escala do resultado público). */
function formatarNota(nota: number): string {
  return String(Math.max(0, Math.min(100, Math.round(nota))))
}

export default function ProntidaoAdmin() {
  const [registros, setRegistros] = useState<ProntidaoRegistro[]>([])
  const [carregando, setCarregando] = useState(true)
  const [selecionado, setSelecionado] = useState<ProntidaoRegistro | null>(null)
  const [modo, setModo] = useState<'visualizar' | 'editar'>(VISUALIZAR)
  const [rascunho, setRascunho] = useState<ProntidaoRegistro | null>(null)
  const [alvoExclusao, setAlvoExclusao] = useState<ProntidaoRegistro | null>(null)
  const [agregados, setAgregados] = useState<{ media: number; total: number }>({
    media: 0,
    total: 0,
  })
  const { toast } = useToast()

  const carregar = useCallback(async () => {
    setCarregando(true)
    try {
      const lista = await prontidaoService.listar()
      setRegistros(lista)
      const total = lista.length
      const media =
        total > 0 ? Math.round(lista.reduce((s, r) => s + (r.pontuacaoFinal ?? 0), 0) / total) : 0
      setAgregados({ media, total })
    } catch (e: any) {
      console.error(e)
      toast({
        title: 'Erro ao carregar',
        description: e.message ?? 'Tente novamente.',
        variant: 'destructive',
      })
    } finally {
      setCarregando(false)
    }
  }, [toast])

  useEffect(() => {
    carregar()
  }, [carregar])

  const abrirVisualizar = (r: ProntidaoRegistro) => {
    setSelecionado(r)
    setRascunho(r)
    setModo(VISUALIZAR)
  }

  const abrirEditar = (r: ProntidaoRegistro) => {
    setSelecionado(r)
    setRascunho(r)
    setModo(EDITAR)
  }

  const salvarEdicao = async () => {
    if (!selecionado || !rascunho) return
    try {
      const atualizado = await prontidaoService.atualizar(selecionado.id, {
        respostas: rascunho.respostas,
        respostasAbertas: rascunho.respostasAbertas ?? { gargalos: '', forcas: '', plano90: '' },
      })
      setRegistros((prev) => prev.map((r) => (r.id === atualizado.id ? atualizado : r)))
      setSelecionado(atualizado)
      setRascunho(atualizado)
      setModo(VISUALIZAR)
      toast({ title: 'Resposta atualizada!' })
    } catch (e: any) {
      toast({
        title: 'Erro ao salvar',
        description: e.message ?? 'Tente novamente.',
        variant: 'destructive',
      })
    }
  }

  const confirmarExclusao = async () => {
    if (!alvoExclusao) return
    try {
      await prontidaoService.excluir(alvoExclusao.id)
      setRegistros((prev) => prev.filter((r) => r.id !== alvoExclusao.id))
      if (selecionado?.id === alvoExclusao.id) {
        setSelecionado(null)
        setRascunho(null)
      }
      toast({ title: 'Resposta excluída' })
    } catch (e: any) {
      toast({
        title: 'Erro ao excluir',
        description: e.message ?? 'Tente novamente.',
        variant: 'destructive',
      })
    } finally {
      setAlvoExclusao(null)
    }
  }

  const baixarPdf = async (r: ProntidaoRegistro) => {
    try {
      await baixarPdfProntidao({ registro: r })
      toast({ title: 'PDF gerado!' })
    } catch (e: any) {
      toast({
        title: 'Erro no PDF',
        description: e.message ?? 'Tente novamente.',
        variant: 'destructive',
      })
    }
  }

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <LogoProntidao className="h-12 w-12" />
          <div>
            <h2 className="text-3xl font-bold tracking-tight" style={{ color: PR_NAVY }}>
              Prontidão da Equipe
            </h2>
            <p className="text-muted-foreground">
              Diagnóstico SaaS — respostas recebidas via link público /prontidao
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={carregar} disabled={carregando}>
            <RefreshCw className={`h-4 w-4 mr-2 ${carregando ? 'animate-spin' : ''}`} />
            Atualizar
          </Button>
          <CopiarLinkButton caminho="/prontidao" label="Copiar link /prontidao" />
        </div>
      </div>

      {/* Agregados */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-2">
              <ClipboardList className="h-4 w-4" style={{ color: PR_ORANGE }} />
              Respostas recebidas
            </CardDescription>
            <CardTitle className="text-3xl" style={{ color: PR_NAVY }}>
              {agregados.total}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-2">
              <Users className="h-4 w-4" style={{ color: PR_ORANGE }} />
              Nota média (0–100)
            </CardDescription>
            <CardTitle className="text-3xl" style={{ color: PR_NAVY }}>
              {agregados.total > 0 ? formatarNota(agregados.media) : '—'}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* Lista */}
      <Card>
        <CardHeader>
          <CardTitle>Respostas</CardTitle>
          <CardDescription>
            Clique em uma resposta para visualizar, editar ou excluir.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nome</TableHead>
                <TableHead>Empresa</TableHead>
                <TableHead>WhatsApp</TableHead>
                <TableHead className="text-center">Nota</TableHead>
                <TableHead>Faixa</TableHead>
                <TableHead>Data</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {carregando ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                    Carregando...
                  </TableCell>
                </TableRow>
              ) : registros.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                    Nenhuma resposta ainda. Compartilhe o link /prontidao.
                  </TableCell>
                </TableRow>
              ) : (
                registros.map((r) => {
                  const nota = r.pontuacaoFinal ?? 0
                  const f = faixaDe(nota)
                  return (
                    <TableRow key={r.id}>
                      <TableCell className="font-medium">{r.nome}</TableCell>
                      <TableCell>{r.empresa}</TableCell>
                      <TableCell>{r.whatsapp}</TableCell>
                      <TableCell className="text-center font-bold" style={{ color: PR_NAVY }}>
                        {formatarNota(nota)}
                      </TableCell>
                      <TableCell>
                        <Badge style={{ backgroundColor: f.cor }} className="text-white">
                          {f.classe}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {r.created ? new Date(r.created).toLocaleDateString('pt-BR') : '—'}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            aria-label={`Visualizar resposta de ${r.nome}`}
                            onClick={() => abrirVisualizar(r)}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            aria-label={`Editar resposta de ${r.nome}`}
                            onClick={() => abrirEditar(r)}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            aria-label={`Baixar PDF da resposta de ${r.nome}`}
                            onClick={() => baixarPdf(r)}
                          >
                            <Download className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-destructive hover:text-destructive"
                            aria-label={`Excluir resposta de ${r.nome}`}
                            onClick={() => setAlvoExclusao(r)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Diálogo visualizar/editar */}
      <Dialog
        open={!!selecionado}
        onOpenChange={(open) => {
          if (!open) {
            setSelecionado(null)
            setRascunho(null)
          }
        }}
      >
        <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
          {selecionado && rascunho && (
            <>
              <DialogHeader>
                <DialogTitle style={{ color: PR_NAVY }}>
                  {modo === EDITAR ? 'Editar resposta' : 'Resposta de'} {selecionado.nome}
                </DialogTitle>
                <DialogDescription>
                  {selecionado.empresa || '—'} · {selecionado.whatsapp || '—'} ·{' '}
                  {selecionado.created
                    ? new Date(selecionado.created).toLocaleDateString('pt-BR')
                    : ''}
                </DialogDescription>
              </DialogHeader>

              <div className="rounded-md border p-4 space-y-2" style={{ background: '#F4F5F9' }}>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-sm font-medium">Nota final</span>
                  <span className="text-lg font-extrabold" style={{ color: PR_NAVY }}>
                    {formatarNota(rascunho.pontuacaoFinal ?? 0)}/100
                  </span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-sm font-medium">Faixa</span>
                  <Badge style={{ backgroundColor: faixaDe(rascunho.pontuacaoFinal ?? 0).cor }}>
                    {faixaDe(rascunho.pontuacaoFinal ?? 0).classe}
                  </Badge>
                </div>
              </div>

              {modo === EDITAR && (
                <div className="space-y-6">
                  {BLOCOS.map((bloco) => (
                    <div key={bloco.id} className="space-y-3">
                      <h4 className="font-semibold" style={{ color: PR_NAVY }}>
                        {bloco.nome}
                      </h4>
                      {bloco.perguntas.map((texto, i) => {
                        const chave = `${bloco.id}:${i}`
                        return (
                          <div key={chave} className="space-y-1">
                            <Label htmlFor={`ed-${chave}`} className="text-sm">
                              {i + 1}. {texto}
                            </Label>
                            <Select
                              value={String(rascunho.respostas?.[chave] ?? '')}
                              onValueChange={(v) =>
                                setRascunho({
                                  ...rascunho,
                                  respostas: { ...rascunho.respostas, [chave]: Number(v) },
                                })
                              }
                            >
                              <SelectTrigger id={`ed-${chave}`}>
                                <SelectValue placeholder="Nota (1–5)" />
                              </SelectTrigger>
                              <SelectContent>
                                {ESCALA_LIKERT.map((op) => (
                                  <SelectItem key={op.valor} value={String(op.valor)}>
                                    {op.valor} — {op.rotulo}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        )
                      })}
                    </div>
                  ))}
                  {(
                    [
                      ['gargalos', '3 principais gargalos'],
                      ['forcas', 'Principais forças'],
                      ['plano90', 'Plano de 90 dias'],
                    ] as const
                  ).map(([campo, rotulo]) => (
                    <div key={campo} className="space-y-1">
                      <Label htmlFor={`ed-${campo}`} className="text-sm">
                        {rotulo}
                      </Label>
                      <Textarea
                        id={`ed-${campo}`}
                        rows={3}
                        value={rascunho.respostasAbertas?.[campo] ?? ''}
                        onChange={(e) =>
                          setRascunho({
                            ...rascunho,
                            respostasAbertas: {
                              ...(rascunho.respostasAbertas ?? {
                                gargalos: '',
                                forcas: '',
                                plano90: '',
                              }),
                              [campo]: e.target.value,
                            },
                          })
                        }
                      />
                    </div>
                  ))}
                </div>
              )}

              {modo === VISUALIZAR && (
                <div className="space-y-6">
                  {BLOCOS.map((bloco) => (
                    <div key={bloco.id} className="space-y-2">
                      <h4 className="font-semibold" style={{ color: PR_NAVY }}>
                        {bloco.nome} — {formatarNota(rascunho.pontuacaoDimensoes?.[bloco.id] ?? 0)}
                        /100
                      </h4>
                      {bloco.perguntas.map((texto, i) => {
                        const v = rascunho.respostas?.[`${bloco.id}:${i}`]
                        return (
                          <div
                            key={`${bloco.id}:${i}`}
                            className="flex justify-between gap-4 text-sm"
                          >
                            <span>
                              {i + 1}. {texto}
                            </span>
                            <span
                              className="font-medium whitespace-nowrap"
                              style={{ color: PR_ORANGE }}
                            >
                              {v ?? '—'}/5
                            </span>
                          </div>
                        )
                      })}
                    </div>
                  ))}
                  {(
                    [
                      ['gargalos', '3 principais gargalos'],
                      ['forcas', 'Principais forças'],
                      ['plano90', 'Plano de 90 dias'],
                    ] as const
                  ).map(([campo, rotulo]) => (
                    <div key={campo} className="space-y-1">
                      <h5 className="text-sm font-medium">{rotulo}</h5>
                      <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                        {rascunho.respostasAbertas?.[campo] || '—'}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              <DialogFooter className="gap-2">
                {modo === VISUALIZAR ? (
                  <>
                    <Button variant="outline" onClick={() => setModo(EDITAR)}>
                      <Pencil className="h-4 w-4 mr-2" /> Editar
                    </Button>
                    <Button
                      onClick={() => baixarPdf(selecionado)}
                      style={{ backgroundColor: PR_ORANGE }}
                      className="text-white"
                    >
                      <Download className="h-4 w-4 mr-2" /> Baixar PDF
                    </Button>
                  </>
                ) : (
                  <>
                    <Button variant="outline" onClick={() => setModo(VISUALIZAR)}>
                      Cancelar
                    </Button>
                    <Button
                      onClick={salvarEdicao}
                      style={{ backgroundColor: PR_NAVY }}
                      className="text-white"
                    >
                      Salvar alterações
                    </Button>
                  </>
                )}
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Confirmação de exclusão */}
      <AlertDialog open={!!alvoExclusao} onOpenChange={(open) => !open && setAlvoExclusao(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir esta resposta?</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2">
                <p>
                  A resposta de {alvoExclusao?.nome || '—'}
                  {alvoExclusao?.empresa ? ` (${alvoExclusao.empresa})` : ''} será apagada
                  permanentemente.
                </p>
                <p className="font-medium text-destructive">
                  Esta ação é permanente e não pode ser desfeita.
                </p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={confirmarExclusao}>Excluir</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
