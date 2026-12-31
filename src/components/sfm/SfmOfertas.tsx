// SFM | Admin: Ofertas com ficha espelhada da página de vendas.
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
import { toast } from '@/hooks/use-toast'
import { SfmFichaEdicao, SfmFichaLeitura } from '@/components/sfm/SfmFicha'
import {
  SFM_NIVEL,
  SFM_TIPOS_OFERTA,
  sfmFichaPadrao,
  sfmFmtBRL,
  type SfmNivel,
  type SfmOferta,
} from '@/lib/sfm'

export function SfmOfertas({
  ofertas,
  onSave,
  onDelete,
}: {
  ofertas: SfmOferta[]
  onSave: (o: SfmOferta) => void
  onDelete: (id: string) => void
}) {
  const [editando, setEditando] = useState<SfmOferta | null>(null)
  const [fichaLida, setFichaLida] = useState<SfmOferta | null>(null)

  function novaOferta() {
    setEditando({
      id: '',
      nome: '',
      tipo: 'Curso online',
      precoCents: 0,
      aceita: true,
      niveisAutorizados: ['Afiliado', 'Parceiro', 'Parceiro de Negócios'],
      carenciaDias: 0,
      ficha: sfmFichaPadrao(),
    })
  }

  function duplicar(o: SfmOferta) {
    setEditando({
      ...(JSON.parse(JSON.stringify(o)) as SfmOferta),
      id: '',
      nome: o.nome + ' (cópia)',
    })
  }

  function salvar() {
    if (!editando) return
    if (!editando.nome.trim()) {
      toast({ title: 'Informe o nome da oferta.', variant: 'destructive' })
      return
    }
    onSave(editando)
    setEditando(null)
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={novaOferta}>Nova oferta</Button>
      </div>

      {ofertas.length === 0 && (
        <Card>
          <CardContent className="py-8 text-center text-sm text-muted-foreground">
            Nenhuma oferta cadastrada. Clique em Nova oferta para começar.
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        {ofertas.map((o) => (
          <Card key={o.id}>
            <CardHeader className="pb-2">
              <CardTitle className="text-base" style={{ color: '#0f2740' }}>
                {o.nome}
              </CardTitle>
              <p className="text-xs text-muted-foreground">
                {o.tipo} · Tabela {sfmFmtBRL(o.precoCents)} · Carência {o.carenciaDias} dias
              </p>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="flex items-center gap-2">
                <span
                  className={
                    'rounded-full border px-2 py-0.5 text-xs font-semibold ' +
                    (o.aceita
                      ? 'border-green-200 bg-green-50 text-green-800'
                      : 'border-red-200 bg-red-50 text-red-800')
                  }
                >
                  {o.aceita ? 'Aceita parceria' : 'Não aceita parceria'}
                </span>
                <span className="text-xs text-muted-foreground">
                  Níveis: {o.niveisAutorizados.length ? o.niveisAutorizados.join(', ') : 'nenhum'}
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                {o.ficha?.promessa || 'Ficha da oferta não preenchida.'}
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <Button variant="outline" size="sm" onClick={() => setFichaLida(o)}>
                  Ver ficha
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setEditando(JSON.parse(JSON.stringify(o)))}
                >
                  Editar
                </Button>
                <Button variant="outline" size="sm" onClick={() => duplicar(o)}>
                  Duplicar ficha
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => {
                    if (
                      window.confirm(
                        'Excluir a oferta "' + o.nome + '"? Esta ação não pode ser desfeita.',
                      )
                    ) {
                      onDelete(o.id)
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

      {fichaLida && (
        <SfmFichaLeitura oferta={fichaLida} aberto onFechar={() => setFichaLida(null)} />
      )}

      <Dialog open={!!editando} onOpenChange={(o) => !o && setEditando(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>{editando?.id ? 'Editar oferta' : 'Nova oferta'}</DialogTitle>
          </DialogHeader>
          {editando && (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label htmlFor="sfm-of-nome">Nome da oferta</Label>
                  <Input
                    id="sfm-of-nome"
                    value={editando.nome}
                    onChange={(e) => setEditando({ ...editando, nome: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <Label>Tipo de oferta</Label>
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
                      {SFM_TIPOS_OFERTA.map((t) => (
                        <SelectItem key={t} value={t}>
                          {t}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label htmlFor="sfm-of-preco">Preço de tabela (R$)</Label>
                  <Input
                    id="sfm-of-preco"
                    type="number"
                    step="0.01"
                    min="0"
                    value={(editando.precoCents / 100).toFixed(2)}
                    onChange={(e) =>
                      setEditando({
                        ...editando,
                        precoCents: Math.round(Number(e.target.value || 0) * 100),
                      })
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="sfm-of-carencia">Carência para liberar comissão (dias)</Label>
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
                <div className="space-y-1">
                  <Label>Aceita programa de parceria</Label>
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
                  <div className="flex flex-wrap gap-2 pt-1">
                    {SFM_NIVEL.map((n: SfmNivel) => {
                      const on = editando.niveisAutorizados.includes(n)
                      return (
                        <button
                          key={n}
                          type="button"
                          onClick={() =>
                            setEditando({
                              ...editando,
                              niveisAutorizados: on
                                ? editando.niveisAutorizados.filter((x) => x !== n)
                                : [...editando.niveisAutorizados, n],
                            })
                          }
                          className={
                            'rounded-full border px-3 py-1 text-xs font-semibold ' +
                            (on
                              ? 'border-transparent text-white'
                              : 'border-input text-muted-foreground')
                          }
                          style={on ? { background: '#0f2740' } : undefined}
                          aria-pressed={on}
                        >
                          {n}
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>
              <div>
                <p className="mb-2 text-sm font-semibold" style={{ color: '#0f2740' }}>
                  Ficha espelhada da página de vendas
                </p>
                <SfmFichaEdicao
                  ficha={editando.ficha || sfmFichaPadrao()}
                  onChange={(f) => setEditando({ ...editando, ficha: f })}
                />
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
    </div>
  )
}
