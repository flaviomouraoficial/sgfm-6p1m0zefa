// SFM | Admin: Vendas (lançamento manual com preview do cálculo antes de
// salvar), Comissões (carência, liberação, ajuste com justificativa) e
// Pagamentos (lote, baixa, desfazer baixa). Cálculos reaproveitados de
// src/lib/sfm.ts, em centavos, sem alteração.
import { useMemo, useState } from 'react'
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
import {
  SFM_STATUS_COMISSAO,
  SFM_STATUS_VENDA,
  sfmCalcularVenda,
  sfmFmtBRL,
  sfmFmtData,
  sfmHoje,
  type SfmEstado,
  type SfmVenda,
} from '@/lib/sfm'

type AcaoEstado = (estado: SfmEstado, msg: string) => Promise<void>

export function SfmVendas({ estado, onSave }: { estado: SfmEstado; onSave: AcaoEstado }) {
  const [form, setForm] = useState({
    data: sfmHoje(),
    parceiroId: '',
    ofertaId: '',
    valor: '',
    forma: 'Pix',
    status: 'Confirmada',
    obs: '',
  })

  const oferta = estado.ofertas.find((o) => o.id === form.ofertaId)
  const parceiro = estado.parceiros.find((p) => p.id === form.parceiroId)
  const valorCents = Math.round(Number(form.valor || 0) * 100)

  const calc = useMemo(() => {
    if (!oferta || !parceiro || !(valorCents > 0)) return null
    return sfmCalcularVenda({ regras: estado.regras, oferta, parceiro, valorCents })
  }, [oferta, parceiro, valorCents, estado.regras])

  const bloqueio = useMemo(() => {
    if (oferta && parceiro) {
      if (!oferta.aceita)
        return (
          'Esta oferta não aceita programa de parceria. Não é possível vincular um parceiro a ' +
          oferta.nome +
          '.'
        )
      if (!oferta.niveis.includes(parceiro.nivel))
        return (
          'A oferta ' +
          oferta.nome +
          ' não autoriza o nível ' +
          parceiro.nivel +
          '. Escolha outra oferta ou parceiro.'
        )
      if (parceiro.status !== 'Ativo') return 'O parceiro ' + parceiro.nome + ' não está ativo.'
    }
    return null
  }, [oferta, parceiro])

  const liberacao = useMemo(() => {
    if (!oferta || !(valorCents > 0)) return null
    const d = new Date(form.data + 'T00:00:00')
    d.setDate(d.getDate() + (oferta.carenciaDias || 0))
    return d.toISOString().slice(0, 10)
  }, [oferta, form.data, valorCents])

  async function salvar() {
    if (!oferta) {
      toast({ title: 'Selecione a oferta.', variant: 'destructive' })
      return
    }
    if (!SFM_STATUS_VENDA.includes(form.status as never)) {
      toast({
        title: 'Escolha um status com efeito de comissão: Confirmada, Cancelada ou Reembolsada.',
        variant: 'destructive',
      })
      return
    }
    if (bloqueio) {
      toast({ title: bloqueio, variant: 'destructive' })
      return
    }
    if (!(valorCents > 0)) {
      toast({ title: 'Informe o valor da venda.', variant: 'destructive' })
      return
    }
    const venda: SfmVenda = {
      id: 'vd-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      data: form.data,
      parceiroId: form.parceiroId || null,
      ofertaId: form.ofertaId,
      valorCents,
      forma: form.forma,
      status: form.status,
      obs: form.obs,
      origem: 'manual',
      created: new Date().toISOString(),
    }
    await onSave(
      { ...estado, vendas: [venda, ...estado.vendas] },
      'Venda registrada com o cálculo exibido antes de salvar.',
    )
    setForm({
      data: sfmHoje(),
      parceiroId: '',
      ofertaId: '',
      valor: '',
      forma: 'Pix',
      status: 'Confirmada',
      obs: '',
    })
  }

  const nomeOferta = (id: string) =>
    estado.ofertas.find((o) => o.id === id)?.nome || 'Oferta removida'
  const nomeParceiro = (id: string | null) =>
    id ? estado.parceiros.find((p) => p.id === id)?.nome || 'Parceiro removido' : 'Venda direta'

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base" style={{ color: '#0f2740' }}>
              Lançar venda
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              Escolha o status: Confirmada, Cancelada ou Reembolsada. O cálculo aparece ao lado
              antes de salvar.
            </p>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="sfm-vd-data">Data da venda</Label>
                <Input
                  id="sfm-vd-data"
                  type="date"
                  value={form.data}
                  onChange={(e) => setForm({ ...form, data: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label>Parceiro</Label>
                <Select
                  value={form.parceiroId || 'direta'}
                  onValueChange={(v) => setForm({ ...form, parceiroId: v === 'direta' ? '' : v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="direta">Sem parceiro (venda direta)</SelectItem>
                    {estado.parceiros.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.nome} ({p.nivel})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1 sm:col-span-2">
                <Label>Oferta</Label>
                <Select
                  value={form.ofertaId || 'nenhuma'}
                  onValueChange={(v) => setForm({ ...form, ofertaId: v === 'nenhuma' ? '' : v })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione a oferta" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="nenhuma" disabled>
                      Selecione a oferta
                    </SelectItem>
                    {estado.ofertas.map((o) => (
                      <SelectItem key={o.id} value={o.id}>
                        {o.nome} ({o.tipo})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="sfm-vd-valor">Valor da venda (R$)</Label>
                <Input
                  id="sfm-vd-valor"
                  type="number"
                  step="0.01"
                  min="0"
                  value={form.valor}
                  onChange={(e) => setForm({ ...form, valor: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="sfm-vd-forma">Forma de pagamento</Label>
                <Input
                  id="sfm-vd-forma"
                  value={form.forma}
                  onChange={(e) => setForm({ ...form, forma: e.target.value })}
                />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <Label>Status</Label>
                <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SFM_STATUS_VENDA.filter((s) => s !== 'Aguardando pagamento').map((s) => (
                      <SelectItem key={s} value={s}>
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  Somente status com efeito de comissão. Aguardando pagamento ficou no fluxo de
                  solicitações.
                </p>
              </div>
              <div className="space-y-1 sm:col-span-2">
                <Label htmlFor="sfm-vd-obs">Observações</Label>
                <Input
                  id="sfm-vd-obs"
                  value={form.obs}
                  onChange={(e) => setForm({ ...form, obs: e.target.value })}
                />
              </div>
            </div>
            {bloqueio && (
              <p className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800">
                {bloqueio}
              </p>
            )}
            <Button onClick={salvar} disabled={!!bloqueio}>
              Registrar venda
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base" style={{ color: '#0f2740' }}>
              Cálculo da comissão
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              Calculado em centavos conforme as regras e a oferta.
            </p>
          </CardHeader>
          <CardContent className="text-sm">
            {!calc ? (
              <p className="rounded-lg border border-dashed px-3 py-6 text-center text-muted-foreground">
                Selecione parceiro, oferta e valor para ver o cálculo.
              </p>
            ) : (
              <div className="space-y-1">
                {[
                  ['Valor bruto', sfmFmtBRL(calc.valorCents)],
                  ['Taxa de processamento', sfmFmtBRL(calc.taxaCents)],
                  ['Base de cálculo', sfmFmtBRL(calc.baseCents)],
                  [
                    'Percentual do nível (' + calc.nivel + ')',
                    calc.pct.toLocaleString('pt-BR') + '%',
                  ],
                  ['Teto aplicável', calc.teto > 0 ? sfmFmtBRL(calc.teto) : 'Sem teto'],
                  ['Teto aplicado', calc.tetoAplicado ? 'Sim' : 'Não'],
                  [
                    'Comissão resultante',
                    sfmFmtBRL(
                      form.status === 'Cancelada' || form.status === 'Reembolsada'
                        ? 0
                        : calc.comissaoCents,
                    ),
                  ],
                  ['Data prevista de liberação', liberacao ? sfmFmtData(liberacao) : '-'],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-3 border-b border-dashed py-1">
                    <span className="text-muted-foreground">{k}</span>
                    <span className="font-medium">{v}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base" style={{ color: '#0f2740' }}>
            Lista de vendas
          </CardTitle>
          <p className="text-xs text-muted-foreground">
            Vendas canceladas ou reembolsadas aparecem riscadas e sem comissão.
          </p>
        </CardHeader>
        <CardContent>
          {estado.vendas.length === 0 ? (
            <p className="rounded-lg border border-dashed px-3 py-6 text-center text-sm text-muted-foreground">
              Nenhuma venda lançada. Preencha o formulário acima e clique em Registrar venda.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-xs uppercase tracking-wide text-muted-foreground">
                    <th className="py-2 pr-3">Data</th>
                    <th className="py-2 pr-3">Parceiro</th>
                    <th className="py-2 pr-3">Oferta</th>
                    <th className="py-2 pr-3 text-right">Valor</th>
                    <th className="py-2 pr-3">Forma</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2 pr-3 text-right">Comissão</th>
                    <th className="py-2">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {estado.vendas.map((v) => {
                    const c = estado.comissoes.find((x) => x.vendaId === v.id)
                    const inativa = v.status === 'Cancelada' || v.status === 'Reembolsada'
                    return (
                      <tr
                        key={v.id}
                        className={
                          'border-b ' + (inativa ? 'text-muted-foreground line-through' : '')
                        }
                      >
                        <td className="py-2 pr-3">{sfmFmtData(v.data)}</td>
                        <td className="py-2 pr-3">{nomeParceiro(v.parceiroId)}</td>
                        <td className="py-2 pr-3">{nomeOferta(v.ofertaId)}</td>
                        <td className="py-2 pr-3 text-right">{sfmFmtBRL(v.valorCents)}</td>
                        <td className="py-2 pr-3">{v.forma}</td>
                        <td className="py-2 pr-3">{v.status}</td>
                        <td className="py-2 pr-3 text-right">
                          {sfmFmtBRL(c && !inativa ? c.comissaoCents : 0)}
                        </td>
                        <td className="py-2">
                          {v.id && (
                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={() => {
                                if (
                                  window.confirm('Excluir esta venda e a comissão correspondente?')
                                ) {
                                  onSave(
                                    {
                                      ...estado,
                                      vendas: estado.vendas.filter((x) => x.id !== v.id),
                                      comissoes: estado.comissoes.filter(
                                        (x) => x.vendaId !== v.id || x.status === 'Paga',
                                      ),
                                    },
                                    'Venda excluída.',
                                  )
                                }
                              }}
                            >
                              Excluir
                            </Button>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

export function SfmComissoes({ estado, onSave }: { estado: SfmEstado; onSave: AcaoEstado }) {
  const [ajuste, setAjuste] = useState<{ id: string; valor: string; motivo: string } | null>(null)

  const nomeParceiro = (id: string) =>
    estado.parceiros.find((p) => p.id === id)?.nome || 'Parceiro removido'
  const nomeOferta = (id: string) =>
    estado.ofertas.find((o) => o.id === id)?.nome || 'Oferta removida'

  const disponivel = estado.comissoes
    .filter((c) => c.status === 'Liberada')
    .reduce((s, c) => s + c.comissaoCents, 0)
  const carencia = estado.comissoes
    .filter((c) => c.status === 'Em carência')
    .reduce((s, c) => s + c.comissaoCents, 0)
  const paga = estado.comissoes
    .filter((c) => c.status === 'Paga')
    .reduce((s, c) => s + c.comissaoCents, 0)

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        {[
          ['Disponível para pagamento', sfmFmtBRL(disponivel)],
          ['Retido na carência', sfmFmtBRL(carencia)],
          ['Já pago', sfmFmtBRL(paga)],
        ].map(([k, v]) => (
          <Card key={k}>
            <CardContent className="pt-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {k}
              </p>
              <p className="text-xl font-bold" style={{ color: '#0f2740' }}>
                {v}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base" style={{ color: '#0f2740' }}>
            Comissões por venda
          </CardTitle>
          <p className="text-xs text-muted-foreground">
            Apenas venda Confirmada gera comissão. Ajuste manual pede justificativa.
          </p>
        </CardHeader>
        <CardContent>
          {estado.comissoes.length === 0 ? (
            <p className="rounded-lg border border-dashed px-3 py-6 text-center text-sm text-muted-foreground">
              Nenhuma comissão gerada. Comissões nascem do clique Recebido ou de vendas confirmadas
              com parceiro.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-xs uppercase tracking-wide text-muted-foreground">
                    <th className="py-2 pr-3">Parceiro</th>
                    <th className="py-2 pr-3">Oferta</th>
                    <th className="py-2 pr-3 text-right">Base</th>
                    <th className="py-2 pr-3 text-right">%</th>
                    <th className="py-2 pr-3 text-right">Comissão</th>
                    <th className="py-2 pr-3">Liberação</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {estado.comissoes.map((c) => (
                    <tr
                      key={c.id}
                      className={
                        'border-b ' +
                        (c.status === 'Cancelada' ? 'text-muted-foreground line-through' : '')
                      }
                    >
                      <td className="py-2 pr-3">{nomeParceiro(c.parceiroId)}</td>
                      <td className="py-2 pr-3">
                        {nomeOferta(c.ofertaId)}
                        {c.ajustado && (
                          <span className="block text-xs text-muted-foreground">
                            Ajustada manualmente
                          </span>
                        )}
                      </td>
                      <td className="py-2 pr-3 text-right">{sfmFmtBRL(c.baseCents)}</td>
                      <td className="py-2 pr-3 text-right">{c.pct.toLocaleString('pt-BR')}%</td>
                      <td className="py-2 pr-3 text-right">{sfmFmtBRL(c.comissaoCents)}</td>
                      <td className="py-2 pr-3">{sfmFmtData(c.dataLiberacao)}</td>
                      <td className="py-2 pr-3">{c.status}</td>
                      <td className="py-2">
                        {c.status !== 'Paga' && c.status !== 'Cancelada' && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              setAjuste({
                                id: c.id,
                                valor: String(c.comissaoCents / 100),
                                motivo: '',
                              })
                            }
                          >
                            Ajustar
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!ajuste} onOpenChange={(o) => !o && setAjuste(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Ajustar comissão</DialogTitle>
          </DialogHeader>
          {ajuste &&
            (() => {
              const c = estado.comissoes.find((x) => x.id === ajuste.id)
              return c ? (
                <div className="space-y-3">
                  <p className="text-sm text-muted-foreground">
                    Valor atual: {sfmFmtBRL(c.comissaoCents)}.
                  </p>
                  <div className="space-y-1">
                    <Label htmlFor="sfm-aj-valor">Novo valor da comissão (R$)</Label>
                    <Input
                      id="sfm-aj-valor"
                      type="number"
                      step="0.01"
                      min="0"
                      value={ajuste.valor}
                      onChange={(e) => setAjuste({ ...ajuste, valor: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="sfm-aj-motivo">Justificativa (obrigatória)</Label>
                    <Input
                      id="sfm-aj-motivo"
                      value={ajuste.motivo}
                      onChange={(e) => setAjuste({ ...ajuste, motivo: e.target.value })}
                    />
                  </div>
                </div>
              ) : null
            })()}
          <DialogFooter>
            <Button variant="outline" onClick={() => setAjuste(null)}>
              Cancelar
            </Button>
            <Button
              onClick={() => {
                if (!ajuste) return
                const motivo = ajuste.motivo.trim()
                if (!motivo) {
                  toast({ title: 'A justificativa é obrigatória.', variant: 'destructive' })
                  return
                }
                const novo = Math.round(Number(ajuste.valor || 0) * 100)
                if (!(novo >= 0)) {
                  toast({ title: 'Informe o novo valor da comissão.', variant: 'destructive' })
                  return
                }
                const c = estado.comissoes.find((x) => x.id === ajuste.id)
                if (!c) return
                onSave(
                  {
                    ...estado,
                    comissoes: estado.comissoes.map((x) =>
                      x.id === c.id
                        ? {
                            ...x,
                            comissaoCents: novo,
                            ajustado: true,
                            ajuste: {
                              motivo,
                              quando: new Date().toLocaleString('pt-BR'),
                              autor: 'Gestão',
                            },
                          }
                        : x,
                    ),
                  },
                  'Comissão ajustada e registrada no histórico.',
                )
                setAjuste(null)
              }}
            >
              Confirmar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export function SfmPagamentos({ estado, onSave }: { estado: SfmEstado; onSave: AcaoEstado }) {
  const [parceiroId, setParceiroId] = useState('')
  const [forma, setForma] = useState('Pix')
  const [comprovante, setComprovante] = useState('')
  const [baixa, setBaixa] = useState<{ id: string; data: string } | null>(null)
  const [desfazer, setDesfazer] = useState<{ id: string; motivo: string } | null>(null)

  const nomeParceiro = (id: string) =>
    estado.parceiros.find((p) => p.id === id)?.nome || 'Parceiro removido'
  const liberadas = estado.comissoes.filter(
    (c) => c.parceiroId === parceiroId && c.status === 'Liberada',
  )
  const totalLote = liberadas.reduce((s, c) => s + c.comissaoCents, 0)
  const abaixo = totalLote < estado.regras.saqueMinCents

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base" style={{ color: '#0f2740' }}>
              Montar lote de pagamento
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              Escolha um parceiro. Só entram comissões liberadas e não pagas.
            </p>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-1">
              <Label>Parceiro</Label>
              <Select
                value={parceiroId || 'nenhum'}
                onValueChange={(v) => setParceiroId(v === 'nenhum' ? '' : v)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o parceiro" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="nenhum" disabled>
                    Selecione o parceiro
                  </SelectItem>
                  {estado.parceiros.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.nome}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                Lotes só são montados com saldo igual ou superior ao saque mínimo.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="sfm-pg-forma">Forma de pagamento</Label>
                <Input id="sfm-pg-forma" value={forma} onChange={(e) => setForma(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="sfm-pg-comp">Comprovante ou observação</Label>
                <Input
                  id="sfm-pg-comp"
                  value={comprovante}
                  onChange={(e) => setComprovante(e.target.value)}
                />
              </div>
            </div>
            {parceiroId ? (
              <div className="space-y-1 rounded-lg border p-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Comissões no lote</span>
                  <span className="font-medium">{liberadas.length}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Total disponível</span>
                  <span className="font-medium">{sfmFmtBRL(totalLote)}</span>
                </div>
                <div className="flex justify-between border-t pt-1 font-semibold">
                  <span>Valor do lote</span>
                  <span>{sfmFmtBRL(totalLote)}</span>
                </div>
              </div>
            ) : (
              <p className="rounded-lg border border-dashed px-3 py-4 text-center text-sm text-muted-foreground">
                Selecione um parceiro para calcular o lote.
              </p>
            )}
            {parceiroId && abaixo && (
              <p className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800">
                Saldo disponível de {sfmFmtBRL(totalLote)} é inferior ao saque mínimo de{' '}
                {sfmFmtBRL(estado.regras.saqueMinCents)}. O lote não pode ser criado ainda.
              </p>
            )}
            <Button
              disabled={!parceiroId || liberadas.length === 0 || abaixo}
              onClick={() => {
                const numero = estado.seqLote || 1
                const lote = {
                  id: 'lt-' + Date.now().toString(36),
                  numero,
                  data: sfmHoje(),
                  parceiroId,
                  qtd: liberadas.length,
                  valorCents: totalLote,
                  forma,
                  comprovante,
                  status: 'Aberto' as const,
                  comissaoIds: liberadas.map((c) => c.id),
                  dataPagamento: null,
                  historico: [],
                }
                onSave(
                  {
                    ...estado,
                    lotes: [lote, ...estado.lotes],
                    comissoes: estado.comissoes.map((c) =>
                      lote.comissaoIds.includes(c.id) ? { ...c, loteId: lote.id } : c,
                    ),
                    seqLote: numero + 1,
                  },
                  'Lote criado com sucesso.',
                )
                setComprovante('')
              }}
            >
              Criar lote
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base" style={{ color: '#0f2740' }}>
              Comissões liberadas do parceiro
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              Itens que entrarão no próximo lote deste parceiro.
            </p>
          </CardHeader>
          <CardContent>
            {liberadas.length === 0 ? (
              <p className="rounded-lg border border-dashed px-3 py-6 text-center text-sm text-muted-foreground">
                {parceiroId
                  ? 'Este parceiro não possui comissões liberadas no momento.'
                  : 'Escolha um parceiro para listar as comissões liberadas.'}
              </p>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-xs uppercase tracking-wide text-muted-foreground">
                    <th className="py-2 pr-3">Oferta</th>
                    <th className="py-2 pr-3">Liberação</th>
                    <th className="py-2 text-right">Comissão</th>
                  </tr>
                </thead>
                <tbody>
                  {liberadas.map((c) => (
                    <tr key={c.id} className="border-b">
                      <td className="py-2 pr-3">
                        {estado.ofertas.find((o) => o.id === c.ofertaId)?.nome || 'Oferta removida'}
                      </td>
                      <td className="py-2 pr-3">{sfmFmtData(c.dataLiberacao)}</td>
                      <td className="py-2 text-right">{sfmFmtBRL(c.comissaoCents)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base" style={{ color: '#0f2740' }}>
            Lotes de pagamento
          </CardTitle>
          <p className="text-xs text-muted-foreground">
            Dar baixa marca as comissões como Paga. Desfazer baixa pede justificativa e volta para
            Liberada.
          </p>
        </CardHeader>
        <CardContent>
          {estado.lotes.length === 0 ? (
            <p className="rounded-lg border border-dashed px-3 py-6 text-center text-sm text-muted-foreground">
              Nenhum lote criado. Selecione um parceiro com saldo liberado e clique em Criar lote.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-xs uppercase tracking-wide text-muted-foreground">
                    <th className="py-2 pr-3">Nº</th>
                    <th className="py-2 pr-3">Data</th>
                    <th className="py-2 pr-3">Parceiro</th>
                    <th className="py-2 pr-3 text-right">Comissões</th>
                    <th className="py-2 pr-3 text-right">Valor</th>
                    <th className="py-2 pr-3">Forma</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {estado.lotes.map((l) => (
                    <tr key={l.id} className="border-b">
                      <td className="py-2 pr-3 font-mono">{String(l.numero).padStart(4, '0')}</td>
                      <td className="py-2 pr-3">{sfmFmtData(l.data)}</td>
                      <td className="py-2 pr-3">{nomeParceiro(l.parceiroId)}</td>
                      <td className="py-2 pr-3 text-right">{l.qtd}</td>
                      <td className="py-2 pr-3 text-right">{sfmFmtBRL(l.valorCents)}</td>
                      <td className="py-2 pr-3">{l.forma}</td>
                      <td className="py-2 pr-3">{l.status === 'Pago' ? 'Pago' : 'Aberto'}</td>
                      <td className="py-2">
                        {l.status === 'Aberto' ? (
                          <Button size="sm" onClick={() => setBaixa({ id: l.id, data: sfmHoje() })}>
                            Dar baixa
                          </Button>
                        ) : (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setDesfazer({ id: l.id, motivo: '' })}
                          >
                            Desfazer baixa
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!baixa} onOpenChange={(o) => !o && setBaixa(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Dar baixa no lote</DialogTitle>
          </DialogHeader>
          <div className="space-y-1">
            <Label htmlFor="sfm-baixa-data">Data do pagamento</Label>
            <Input
              id="sfm-baixa-data"
              type="date"
              value={baixa?.data || sfmHoje()}
              onChange={(e) => baixa && setBaixa({ ...baixa, data: e.target.value })}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBaixa(null)}>
              Cancelar
            </Button>
            <Button
              onClick={() => {
                if (!baixa) return
                const lote = estado.lotes.find((l) => l.id === baixa.id)
                if (!lote) return
                onSave(
                  {
                    ...estado,
                    lotes: estado.lotes.map((l) =>
                      l.id === lote.id
                        ? {
                            ...l,
                            status: 'Pago' as const,
                            dataPagamento: baixa.data,
                            historico: [
                              {
                                data: new Date().toLocaleString('pt-BR'),
                                acao: 'Baixa',
                                motivo: 'Pagamento confirmado em ' + sfmFmtData(baixa.data),
                                autor: 'Gestão',
                              },
                              ...(l.historico || []),
                            ],
                          }
                        : l,
                    ),
                    comissoes: estado.comissoes.map((c) =>
                      lote.comissaoIds.includes(c.id) ? { ...c, status: 'Paga' as const } : c,
                    ),
                  },
                  'Baixa registrada. Comissões do lote marcadas como pagas.',
                )
                setBaixa(null)
              }}
            >
              Dar baixa
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!desfazer} onOpenChange={(o) => !o && setDesfazer(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Desfazer baixa</DialogTitle>
          </DialogHeader>
          <div className="space-y-1">
            <Label htmlFor="sfm-desf-motivo">Justificativa (obrigatória)</Label>
            <Input
              id="sfm-desf-motivo"
              value={desfazer?.motivo || ''}
              onChange={(e) => desfazer && setDesfazer({ ...desfazer, motivo: e.target.value })}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDesfazer(null)}>
              Cancelar
            </Button>
            <Button
              onClick={() => {
                if (!desfazer) return
                const motivo = desfazer.motivo.trim()
                if (!motivo) {
                  toast({
                    title: 'Informe a justificativa para desfazer a baixa.',
                    variant: 'destructive',
                  })
                  return
                }
                const lote = estado.lotes.find((l) => l.id === desfazer.id)
                if (!lote) return
                onSave(
                  {
                    ...estado,
                    lotes: estado.lotes.map((l) =>
                      l.id === lote.id
                        ? {
                            ...l,
                            status: 'Aberto' as const,
                            dataPagamento: null,
                            historico: [
                              {
                                data: new Date().toLocaleString('pt-BR'),
                                acao: 'Baixa desfeita',
                                motivo,
                                autor: 'Gestão',
                              },
                              ...(l.historico || []),
                            ],
                          }
                        : l,
                    ),
                    comissoes: estado.comissoes.map((c) =>
                      lote.comissaoIds.includes(c.id) && c.status === 'Paga'
                        ? { ...c, status: 'Liberada' as const }
                        : c,
                    ),
                  },
                  'Baixa desfeita. Lote reaberto.',
                )
                setDesfazer(null)
              }}
            >
              Confirmar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
