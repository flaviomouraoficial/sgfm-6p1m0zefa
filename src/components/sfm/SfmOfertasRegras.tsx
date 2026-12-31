// SFM | Admin: Ofertas com ficha espelhada da página de vendas (campos
// completos, duplicar ficha), Regras editáveis com restaurar padrões, campo
// de taxa de processamento pronto para o gestor preencher e regulamento com
// os níveis Afiliado, Parceiro e Parceiro de Negócios.
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { toast } from '@/hooks/use-toast'
import { SfmFichaOferta } from '@/components/sfm/SfmFicha'
import {
  SFM_NIVEL,
  SFM_TIPOS,
  sfmFmtBRL,
  type SfmEstado,
  type SfmFichaOferta as SfmFichaOfertaTipo,
  type SfmOferta,
  type SfmRegras,
} from '@/lib/sfm'

export function SfmOfertasAdmin({
  estado,
  onSave,
}: {
  estado: SfmEstado
  onSave: (estado: SfmEstado, msg: string) => Promise<void>
}) {
  const [editando, setEditando] = useState<SfmOferta | null>(null)

  function novaOferta(): SfmOferta {
    return {
      id: '',
      nome: '',
      tipo: 'Curso online',
      precoCents: 0,
      aceita: true,
      niveis: [...SFM_NIVEL],
      carenciaDias: 30,
      ficha: {
        paginaVendas: '',
        promessa: '',
        paraQuem: '',
        paraQuemNao: '',
        incluido: [],
        naoIncluido: [],
        formato: '',
        preRequisitos: '',
        descontoVista: '',
        garantiaDias: 7,
        reembolso: '',
        posicaoEscada: 'principal',
        falaOficial: '',
        pontosAtencao: '',
      },
      obs: '',
    }
  }

  async function salvar() {
    if (!editando) return
    if (!editando.nome.trim()) {
      toast({ title: 'Informe o nome da oferta.', variant: 'destructive' })
      return
    }
    let ofertas: SfmOferta[]
    if (editando.id) {
      ofertas = estado.ofertas.map((o) => (o.id === editando.id ? editando : o))
    } else {
      ofertas = [
        ...estado.ofertas,
        {
          ...editando,
          id: 'of-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        },
      ]
    }
    await onSave({ ...estado, ofertas }, 'Oferta salva com a ficha espelhada da página de vendas.')
    setEditando(null)
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={() => setEditando(novaOferta())}>Nova oferta</Button>
      </div>

      {estado.ofertas.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-sm text-muted-foreground">
            Nenhuma oferta cadastrada. Clique em Nova oferta para começar.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {estado.ofertas.map((o) => (
            <Card key={o.id}>
              <CardHeader className="pb-2">
                <CardTitle className="text-base" style={{ color: '#0f2740' }}>
                  {o.nome}
                </CardTitle>
                <p className="text-xs text-muted-foreground">
                  {o.tipo} · {sfmFmtBRL(o.precoCents)} · carência {o.carenciaDias} dias ·{' '}
                  {o.aceita ? 'aceita parceria para ' + o.niveis.join(', ') : 'não aceita parceria'}
                </p>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                {o.ficha?.promessa && <p className="text-muted-foreground">{o.ficha.promessa}</p>}
                <div className="flex flex-wrap gap-2 pt-1">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setEditando(JSON.parse(JSON.stringify(o)))}
                  >
                    Editar
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const copia: SfmOferta = JSON.parse(JSON.stringify(o))
                      copia.id = ''
                      copia.nome = o.nome + ' (cópia)'
                      setEditando(copia)
                    }}
                  >
                    Duplicar ficha
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={async () => {
                      const usada =
                        estado.vendas.some((v) => v.ofertaId === o.id) ||
                        estado.solicitacoes.some((s) => s.ofertaId === o.id)
                      if (usada) {
                        toast({
                          title:
                            'Esta oferta possui vendas ou solicitações vinculadas. Mantenha a oferta.',
                          variant: 'destructive',
                        })
                        return
                      }
                      if (
                        window.confirm(
                          'Excluir a oferta ' + o.nome + '? Esta ação não pode ser desfeita.',
                        )
                      ) {
                        await onSave(
                          { ...estado, ofertas: estado.ofertas.filter((x) => x.id !== o.id) },
                          'Oferta excluída.',
                        )
                      }
                    }}
                  >
                    Excluir
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={!!editando} onOpenChange={(o) => !o && setEditando(null)}>
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editando?.id ? 'Editar oferta' : 'Nova oferta'}</DialogTitle>
          </DialogHeader>
          {editando && (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1 sm:col-span-2">
                  <Label htmlFor="sfm-of-nome">
                    Nome comercial (exatamente como na página de vendas)
                  </Label>
                  <Input
                    id="sfm-of-nome"
                    value={editando.nome}
                    onChange={(e) => setEditando({ ...editando, nome: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <Label>Tipo</Label>
                  <Select
                    value={editando.tipo}
                    onValueChange={(v) =>
                      setEditando({ ...editando, tipo: v as SfmOferta['tipo'] })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {SFM_TIPOS.map((t) => (
                        <SelectItem key={t} value={t}>
                          {t}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label htmlFor="sfm-of-preco">Investimento de tabela (R$)</Label>
                  <Input
                    id="sfm-of-preco"
                    type="number"
                    step="0.01"
                    min="0"
                    value={editando.precoCents / 100}
                    onChange={(e) =>
                      setEditando({
                        ...editando,
                        precoCents: Math.round(Number(e.target.value || 0) * 100),
                      })
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="sfm-of-url">Endereço da página de vendas</Label>
                  <Input
                    id="sfm-of-url"
                    type="url"
                    value={editando.ficha.paginaVendas}
                    onChange={(e) =>
                      setEditando({
                        ...editando,
                        ficha: { ...editando.ficha, paginaVendas: e.target.value },
                      })
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="sfm-of-carencia">Dias de carência para liberação</Label>
                  <Input
                    id="sfm-of-carencia"
                    type="number"
                    min="0"
                    value={editando.carenciaDias}
                    onChange={(e) =>
                      setEditando({ ...editando, carenciaDias: Number(e.target.value || 0) })
                    }
                  />
                </div>
              </div>

              <div className="rounded-lg border p-3 space-y-3">
                <p className="text-sm font-semibold" style={{ color: '#0f2740' }}>
                  Programa de parceria
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label>Aceita programa de parceria?</Label>
                    <Select
                      value={editando.aceita ? 'sim' : 'nao'}
                      onValueChange={(v) => setEditando({ ...editando, aceita: v === 'sim' })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="sim">Sim</SelectItem>
                        <SelectItem value="nao">Não</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label>Níveis autorizados</Label>
                    <div className="flex flex-wrap gap-3 pt-1">
                      {SFM_NIVEL.map((n) => (
                        <label key={n} className="flex items-center gap-1 text-sm">
                          <input
                            type="checkbox"
                            checked={editando.niveis.includes(n)}
                            onChange={(e) =>
                              setEditando({
                                ...editando,
                                niveis: e.target.checked
                                  ? [...editando.niveis, n]
                                  : editando.niveis.filter((x) => x !== n),
                              })
                            }
                          />
                          {n}
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-lg border p-3 space-y-3">
                <p className="text-sm font-semibold" style={{ color: '#0f2740' }}>
                  Ficha espelhada da página de vendas
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1 sm:col-span-2">
                    <Label htmlFor="sfm-of-promessa">Promessa central em uma frase</Label>
                    <Input
                      id="sfm-of-promessa"
                      value={editando.ficha.promessa}
                      onChange={(e) =>
                        setEditando({
                          ...editando,
                          ficha: { ...editando.ficha, promessa: e.target.value },
                        })
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="sfm-of-paraquem">Para quem é</Label>
                    <Textarea
                      id="sfm-of-paraquem"
                      rows={2}
                      value={editando.ficha.paraQuem}
                      onChange={(e) =>
                        setEditando({
                          ...editando,
                          ficha: { ...editando.ficha, paraQuem: e.target.value },
                        })
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="sfm-of-nao">Para quem não é</Label>
                    <Textarea
                      id="sfm-of-nao"
                      rows={2}
                      value={editando.ficha.paraQuemNao}
                      onChange={(e) =>
                        setEditando({
                          ...editando,
                          ficha: { ...editando.ficha, paraQuemNao: e.target.value },
                        })
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="sfm-of-incluido">
                      O que está incluído (uma linha por item)
                    </Label>
                    <Textarea
                      id="sfm-of-incluido"
                      rows={3}
                      value={editando.ficha.incluido.join('\n')}
                      onChange={(e) =>
                        setEditando({
                          ...editando,
                          ficha: {
                            ...editando.ficha,
                            incluido: e.target.value.split('\n').filter(Boolean),
                          },
                        })
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="sfm-of-naoincluido">
                      O que não está incluído (uma linha por item)
                    </Label>
                    <Textarea
                      id="sfm-of-naoincluido"
                      rows={3}
                      value={editando.ficha.naoIncluido.join('\n')}
                      onChange={(e) =>
                        setEditando({
                          ...editando,
                          ficha: {
                            ...editando.ficha,
                            naoIncluido: e.target.value.split('\n').filter(Boolean),
                          },
                        })
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="sfm-of-formato">Formato de entrega e duração</Label>
                    <Input
                      id="sfm-of-formato"
                      value={editando.ficha.formato}
                      onChange={(e) =>
                        setEditando({
                          ...editando,
                          ficha: { ...editando.ficha, formato: e.target.value },
                        })
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="sfm-of-prereq">Pré-requisitos</Label>
                    <Input
                      id="sfm-of-prereq"
                      value={editando.ficha.preRequisitos}
                      onChange={(e) =>
                        setEditando({
                          ...editando,
                          ficha: { ...editando.ficha, preRequisitos: e.target.value },
                        })
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="sfm-of-pagto">Formas de pagamento aceitas</Label>
                    <Input
                      id="sfm-of-pagto"
                      value={editando.ficha.formasPagamento || ''}
                      onChange={(e) =>
                        setEditando({
                          ...editando,
                          ficha: { ...editando.ficha, formasPagamento: e.target.value },
                        })
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="sfm-of-parcelas">Número máximo de parcelas</Label>
                    <Input
                      id="sfm-of-parcelas"
                      type="number"
                      min="1"
                      value={editando.ficha.maxParcelas || 1}
                      onChange={(e) =>
                        setEditando({
                          ...editando,
                          ficha: { ...editando.ficha, maxParcelas: Number(e.target.value || 1) },
                        })
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="sfm-of-desconto">Desconto à vista (quando houver)</Label>
                    <Input
                      id="sfm-of-desconto"
                      value={editando.ficha.descontoVista}
                      onChange={(e) =>
                        setEditando({
                          ...editando,
                          ficha: { ...editando.ficha, descontoVista: e.target.value },
                        })
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="sfm-of-garantia">Garantia em dias</Label>
                    <Input
                      id="sfm-of-garantia"
                      type="number"
                      min="0"
                      value={editando.ficha.garantiaDias}
                      onChange={(e) =>
                        setEditando({
                          ...editando,
                          ficha: { ...editando.ficha, garantiaDias: Number(e.target.value || 0) },
                        })
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="sfm-of-reembolso">Regras de reembolso</Label>
                    <Input
                      id="sfm-of-reembolso"
                      value={editando.ficha.reembolso}
                      onChange={(e) =>
                        setEditando({
                          ...editando,
                          ficha: { ...editando.ficha, reembolso: e.target.value },
                        })
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>Posição na escada de valor</Label>
                    <Select
                      value={editando.ficha.posicaoEscada}
                      onValueChange={(v) =>
                        setEditando({
                          ...editando,
                          ficha: {
                            ...editando.ficha,
                            posicaoEscada: v as SfmFichaOfertaTipo['posicaoEscada'],
                          },
                        })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="entrada">Oferta de entrada</SelectItem>
                        <SelectItem value="principal">Principal</SelectItem>
                        <SelectItem value="upsell">Upsell</SelectItem>
                        <SelectItem value="downsell">Downsell</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1 sm:col-span-2">
                    <Label htmlFor="sfm-of-fala">Fala oficial do parceiro</Label>
                    <Textarea
                      id="sfm-of-fala"
                      rows={2}
                      value={editando.ficha.falaOficial}
                      onChange={(e) =>
                        setEditando({
                          ...editando,
                          ficha: { ...editando.ficha, falaOficial: e.target.value },
                        })
                      }
                    />
                  </div>
                  <div className="space-y-1 sm:col-span-2">
                    <Label htmlFor="sfm-of-atencao">
                      Pontos de atenção (o que o parceiro não pode dizer)
                    </Label>
                    <Textarea
                      id="sfm-of-atencao"
                      rows={2}
                      value={editando.ficha.pontosAtencao}
                      onChange={(e) =>
                        setEditando({
                          ...editando,
                          ficha: { ...editando.ficha, pontosAtencao: e.target.value },
                        })
                      }
                    />
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">
                  O parceiro precisa reproduzir as condições exatamente como descritas na página de
                  vendas, sem criar condição própria.
                </p>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditando(null)}>
              Cancelar
            </Button>
            <Button onClick={salvar}>Salvar oferta</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Card>
        <CardHeader>
          <CardTitle className="text-base" style={{ color: '#0f2740' }}>
            Visualização da ficha
          </CardTitle>
          <p className="text-xs text-muted-foreground">
            É assim que o parceiro vê a ficha de cada oferta, em modo leitura.
          </p>
        </CardHeader>
        <CardContent>
          {estado.ofertas.length > 0 ? <SfmFichaOferta oferta={estado.ofertas[0]} /> : null}
        </CardContent>
      </Card>
    </div>
  )
}

export function SfmRegras({
  estado,
  onSave,
}: {
  estado: SfmEstado
  onSave: (estado: SfmEstado, msg: string) => Promise<void>
}) {
  const [r, setR] = useState<SfmRegras>(JSON.parse(JSON.stringify(estado.regras)))
  const [taxaTxt, setTaxaTxt] = useState(
    estado.regras.taxaPct > 0 || estado.regras.taxaFixaCents > 0
      ? String(estado.regras.taxaPct)
      : '',
  )

  async function salvar() {
    await onSave(
      {
        ...estado,
        regras: { ...r, taxaPct: Number(taxaTxt || 0) },
      },
      'Regras salvas. Os cálculos foram atualizados.',
    )
  }

  async function restaurar() {
    if (!window.confirm('Restaurar todas as regras para os valores padrão do programa?')) return
    const padrao: SfmRegras = {
      servicos: {
        Afiliado: { pct: 8, tetoCents: 150000 },
        Parceiro: { pct: 10, tetoCents: 200000 },
        'Parceiro de Negócios': { pct: 12, tetoCents: 250000 },
      },
      cursos: { Afiliado: 40, Parceiro: 45, 'Parceiro de Negócios': 50 },
      rastreioDias: 180,
      carenciaServicosDias: 30,
      saqueMinCents: 50000,
      inatividadeDias: 120,
      avisoPrevioDias: 30,
      taxaPct: 0,
      taxaFixaCents: 0,
    }
    setR(padrao)
    setTaxaTxt('')
    await onSave({ ...estado, regras: padrao }, 'Regras restauradas para o padrão.')
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={restaurar}>
          Restaurar padrões
        </Button>
        <Button onClick={salvar}>Salvar regras</Button>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base" style={{ color: '#0f2740' }}>
              Comissão por nível em serviços
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              Percentual sobre a base de cálculo e teto em reais por nível.
            </p>
          </CardHeader>
          <CardContent className="space-y-3">
            {SFM_NIVEL.map((n) => (
              <div key={n} className="grid grid-cols-3 items-end gap-2">
                <p className="text-sm font-medium">{n}</p>
                <div className="space-y-1">
                  <Label htmlFor={'sfm-rg-pct-' + n}>Percentual (%)</Label>
                  <Input
                    id={'sfm-rg-pct-' + n}
                    type="number"
                    step="0.01"
                    min="0"
                    value={r.servicos[n]?.pct ?? 0}
                    onChange={(e) =>
                      setR({
                        ...r,
                        servicos: {
                          ...r.servicos,
                          [n]: { ...r.servicos[n], pct: Number(e.target.value || 0) },
                        },
                      })
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor={'sfm-rg-teto-' + n}>Teto (R$)</Label>
                  <Input
                    id={'sfm-rg-teto-' + n}
                    type="number"
                    step="0.01"
                    min="0"
                    value={(r.servicos[n]?.tetoCents ?? 0) / 100}
                    onChange={(e) =>
                      setR({
                        ...r,
                        servicos: {
                          ...r.servicos,
                          [n]: {
                            ...r.servicos[n],
                            tetoCents: Math.round(Number(e.target.value || 0) * 100),
                          },
                        },
                      })
                    }
                  />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base" style={{ color: '#0f2740' }}>
              Comissão por nível em cursos
            </CardTitle>
            <p className="text-xs text-muted-foreground">Cursos online não têm teto de comissão.</p>
          </CardHeader>
          <CardContent className="space-y-3">
            {SFM_NIVEL.map((n) => (
              <div key={n} className="grid grid-cols-2 items-end gap-2">
                <p className="text-sm font-medium">{n}</p>
                <div className="space-y-1">
                  <Label htmlFor={'sfm-rg-curso-' + n}>Percentual (%)</Label>
                  <Input
                    id={'sfm-rg-curso-' + n}
                    type="number"
                    step="0.01"
                    min="0"
                    value={r.cursos[n] ?? 0}
                    onChange={(e) =>
                      setR({ ...r, cursos: { ...r.cursos, [n]: Number(e.target.value || 0) } })
                    }
                  />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base" style={{ color: '#0f2740' }}>
            Parâmetros operacionais
          </CardTitle>
          <p className="text-xs text-muted-foreground">
            Prazos, carências e limites usados pelas rotinas do programa.
          </p>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div className="space-y-1">
            <Label htmlFor="sfm-rg-rastreio">Prazo de rastreamento do link (dias)</Label>
            <Input
              id="sfm-rg-rastreio"
              type="number"
              min="1"
              value={r.rastreioDias}
              onChange={(e) => setR({ ...r, rastreioDias: Number(e.target.value || 0) })}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="sfm-rg-carencia">Carência para liberar serviços (dias)</Label>
            <Input
              id="sfm-rg-carencia"
              type="number"
              min="0"
              value={r.carenciaServicosDias}
              onChange={(e) => setR({ ...r, carenciaServicosDias: Number(e.target.value || 0) })}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="sfm-rg-saque">Saque mínimo acumulado (R$)</Label>
            <Input
              id="sfm-rg-saque"
              type="number"
              step="0.01"
              min="0"
              value={r.saqueMinCents / 100}
              onChange={(e) =>
                setR({ ...r, saqueMinCents: Math.round(Number(e.target.value || 0) * 100) })
              }
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="sfm-rg-inatividade">Prazo de desligamento por inatividade (dias)</Label>
            <Input
              id="sfm-rg-inatividade"
              type="number"
              min="1"
              value={r.inatividadeDias}
              onChange={(e) => setR({ ...r, inatividadeDias: Number(e.target.value || 0) })}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="sfm-rg-aviso">Aviso prévio (dias)</Label>
            <Input
              id="sfm-rg-aviso"
              type="number"
              min="0"
              value={r.avisoPrevioDias}
              onChange={(e) => setR({ ...r, avisoPrevioDias: Number(e.target.value || 0) })}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="sfm-rg-taxa">Taxa de processamento (%)</Label>
            <Input
              id="sfm-rg-taxa"
              type="number"
              step="0.01"
              min="0"
              max="100"
              placeholder="A informar pelo gestor"
              value={taxaTxt}
              onChange={(e) => setTaxaTxt(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              Hoje está zero. Quando o percentual e a parte fixa do gateway forem informados,
              atualize aqui e o regulamento.
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base" style={{ color: '#0f2740' }}>
            Regulamento exibido ao parceiro
          </CardTitle>
          <p className="text-xs text-muted-foreground">
            Escada de valor e escopo por nível. Parceiro de Negócios é o nível de topo. In company
            nunca é vendida pelo parceiro, apenas indicação qualificada.
          </p>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          {[
            [
              'Afiliado',
              'Comercializa curso online aberto ao canal. Indica diagnóstico, mentoria e in company. Ganha 40% em cursos e 8% em serviços, com teto de R$ 1.500,00 por venda.',
            ],
            [
              'Parceiro',
              'Comercializa curso online, diagnóstico e vagas de turma aberta. Indica mentoria e in company. Ganha 45% em cursos e 10% em serviços, com teto de R$ 2.000,00 por venda.',
            ],
            [
              'Parceiro de Negócios',
              'Comercializa curso online, diagnóstico e mentoria no contrato padrão. Apenas indica in company. Ganha 50% em cursos e 12% em serviços, com teto de R$ 2.500,00 por venda.',
            ],
          ].map(([n, t]) => (
            <p key={n}>
              <strong style={{ color: '#0f2740' }}>{n}.</strong> {t}
            </p>
          ))}
          <p className="text-xs text-muted-foreground">
            A comissão passa a contar a partir do recebimento confirmado pelo admin. A taxa de
            processamento hoje é zero; o percentual e a parte fixa do gateway serão informados pelo
            gestor.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
