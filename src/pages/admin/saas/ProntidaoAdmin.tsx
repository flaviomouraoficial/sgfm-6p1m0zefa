import { useState, useEffect, useCallback } from 'react'
import { useToast } from '@/hooks/use-toast'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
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
} from '@/components/ui/table'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Checkbox } from '@/components/ui/checkbox'
import { Users, ClipboardList, Eye, Pencil, Download, RefreshCw } from 'lucide-react'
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
import { baixarPdfProntidao, ProntidaoPdfDados } from '@/lib/prontidao-pdf'
import { PR_WHATSAPP } from '@/lib/prontidao-data'
import { ExcluirAvaliacaoButton } from '@/components/pesquisa/ExcluirAvaliacaoButton'
import {
  BLOCOS,
  ESCALA_LIKERT,
  PERGUNTAS,
  PERGUNTAS_ABERTAS,
  calcularResultado,
  formatarNota,
  faixaDaNota,
  PR_NAVY,
  PR_ORANGE,
} from '@/lib/prontidao-data'

const STORAGE_KEY = 'prontidao_autosave_v1'

const RESPONDER = 'responder'
const VISUALIZAR = 'visualizar'
const EDITAR = 'editar'

export default function ProntidaoAdmin() {
  const [registros, setRegistros] = useState<ProntidaoRegistro[]>([])
  const [carregando, setCarregando] = useState(true)
  const [selecionado, setSelecionado] = useState<ProntidaoRegistro | null>(null)
  const [modo, setModo] = useState<'visualizar' | 'editar'>(VISUALIZAR)
  const [rascunho, setRascunho] = useState<ProntidaoRegistro | null>(null)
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
      const media = total > 0 ? Math.round(lista.reduce((s, r) => s + (r.nota ?? 0), 0) / total) : 0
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
        nota: rascunho.nota,
        respostas: rascunho.respostas,
        abertas: rascunho.abertas,
      })
      setRegistros((prev) => prev.map((r) => (r.id === atualizado.id ? atualizado : r)))
      setSelecionado(atualizado)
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

  const excluir = async (id: string) => {
    try {
      await prontidaoService.excluir(id)
      setRegistros((prev) => prev.filter((r) => r.id !== id))
      if (selecionado?.id === id) {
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
    }
  }

  const baixarPdf = async (r: ProntidaoRegistro) => {
    try {
      await baixarPdfProntidao(r)
      toast({ title: 'PDF gerado!' })
    } catch (e: any) {
      toast({
        title: 'Erro no PDF',
        description: e.message ?? 'Tente novamente.',
        variant: 'destructive',
      })
    }
  }

  const faixa = (nota: number) => faixaDaNota(nota)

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
          <CopiarLinkButton path="/prontidao" label="Copiar link /prontidao" />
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
              {agregados.total > 0 ? `${agregados.media}` : '—'}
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
                  const nota = r.nota ?? 0
                  const f = faixa(nota)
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
                          {f.rotulo}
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
                          <ExcluirAvaliacaoButton
                            colecao="v1_prontidao_respostas"
                            id={r.id}
                            descricao={`a resposta de ${r.nome}`}
                            onConfirm={() => excluir(r.id)}
                          />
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
                  {selecionado.empresa} · {selecionado.whatsapp} ·{' '}
                  {selecionado.created
                    ? new Date(selecionado.created).toLocaleDateString('pt-BR')
                    : ''}
                </DialogDescription>
              </DialogHeader>

              {modo === EDITAR && (
                <div className="space-y-6">
                  {(Object.keys(BLOCOS) as (keyof typeof BLOCOS)[]).map((bk) => (
                    <div key={bk} className="space-y-3">
                      <h4 className="font-semibold" style={{ color: PR_NAVY }}>
                        {BLOCOS[bk].titulo}
                      </h4>
                      {PERGUNTAS.filter((p) => p.bloco === bk).map((p) => (
                        <div key={p.id} className="space-y-1">
                          <Label htmlFor={`ed-${p.id}`} className="text-sm">
                            {p.texto}
                          </Label>
                          <Select
                            value={String(rascunho.respostas?.[p.id] ?? '')}
                            onValueChange={(v) =>
                              setRascunho({
                                ...rascunho,
                                respostas: { ...rascunho.respostas, [p.id]: Number(v) },
                              })
                            }
                          >
                            <SelectTrigger id={`ed-${p.id}`}>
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
                      ))}
                    </div>
                  ))}
                  {PERGUNTAS_ABERTAS.map((ab) => (
                    <div key={ab.id} className="space-y-1">
                      <Label htmlFor={`ed-${ab.id}`} className="text-sm">
                        {ab.texto}
                      </Label>
                      <Textarea
                        id={`ed-${ab.id}`}
                        rows={3}
                        value={rascunho.abertas?.[ab.id] ?? ''}
                        onChange={(e) =>
                          setRascunho({
                            ...rascunho,
                            abertas: { ...rascunho.abertas, [ab.id]: e.target.value },
                          })
                        }
                      />
                    </div>
                  ))}
                </div>
              )}

              {modo === VISUALIZAR && (
                <div className="space-y-6">
                  {(Object.keys(BLOCOS) as (keyof typeof BLOCOS)[]).map((bk) => (
                    <div key={bk} className="space-y-2">
                      <h4 className="font-semibold" style={{ color: PR_NAVY }}>
                        {BLOCOS[bk].titulo}
                      </h4>
                      {PERGUNTAS.filter((p) => p.bloco === bk).map((p) => (
                        <div key={p.id} className="flex justify-between gap-4 text-sm">
                          <span>{p.texto}</span>
                          <span
                            className="font-medium whitespace-nowrap"
                            style={{ color: PR_ORANGE }}
                          >
                            {rascunho.respostas?.[p.id] ?? '—'}/5
                          </span>
                        </div>
                      ))}
                    </div>
                  ))}
                  {PERGUNTAS_ABERTAS.map((ab) => (
                    <div key={ab.id} className="space-y-1">
                      <h5 className="text-sm font-medium">{ab.texto}</h5>
                      <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                        {rascunho.abertas?.[ab.id] || '—'}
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
    </div>
  )
}
