// SFM | Área do parceiro: Pedidos de venda (formulário da máquina de estados,
// lista própria com linha de tempo, faixa do próximo passo), fichas de oferta
// (Ver ficha, Copiar resumo), regulamento e conta corrente. Sem dado de
// comissão antes do Recebido.
import { useEffect, useMemo, useState } from 'react'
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
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { toast } from '@/hooks/use-toast'
import pb from '@/lib/pocketbase/client'
import { SfmBadgeSituacao, SfmFichaOferta, SfmTimeline } from '@/components/sfm/SfmShared'
import {
  SFM_NIVEL,
  sfmCalcularVenda,
  sfmEscopoTexto,
  sfmFmtBRL,
  sfmFmtData,
  sfmHoje,
  type SfmEstado,
  type SfmSolicitacao,
} from '@/lib/sfm'
import { sfmCriarSolicitacao, sfmProximoPasso, sfmEstadoPadrao } from '@/lib/sfm-estado'
import { sfmCarregarEstado, sfmSalvarRegistro } from '@/services/sfm'
import { SFM_COLECOES } from '@/lib/sfm'

const ABAS_PARCEIRO = ['Pedidos de venda', 'Ofertas', 'Conta corrente', 'Regulamento']

export function SfmParceiroPage() {
  const [estado, setEstado] = useState<SfmEstado>(() => ({ ...sfmEstadoPadrao() }))
  const [carregando, setCarregando] = useState(true)
  const [aba, setAba] = useState(ABAS_PARCEIRO[0])
  const [ficha, setFicha] = useState<string | null>(null)
  const [form, setForm] = useState({
    ofertaId: '',
    dataPrevista: sfmHoje(),
    valor: '',
    forma: 'Pix',
    parcelas: '1',
    nomeComprador: '',
    emailComprador: '',
    telefoneComprador: '',
    docComprador: '',
    empresa: '',
    obs: '',
  })

  // O parceiro autenticado (usuário PocketBase cujo e-mail bate com o
  // cadastro) vê apenas o que é dele.
  const meuEmail = (pb.authStore.record?.email || '').toLowerCase()
  const meuParceiro = useMemo(
    () => estado.parceiros.find((p) => (p.email || '').toLowerCase() === meuEmail) || null,
    [estado.parceiros, meuEmail],
  )
  const meusPedidos = useMemo(
    () => (meuParceiro ? estado.solicitacoes.filter((s) => s.parceiroId === meuParceiro.id) : []),
    [estado.solicitacoes, meuParceiro],
  )
  const meuExtrato = useMemo(
    () => (meuParceiro ? estado.extrato.filter((e) => e.parceiroId === meuParceiro.id) : []),
    [estado.extrato, meuParceiro],
  )

  useEffect(() => {
    sfmCarregarEstado()
      .then(setEstado)
      .catch(() =>
        toast({ title: 'Não foi possível carregar os dados do programa.', variant: 'destructive' }),
      )
      .finally(() => setCarregando(false))
  }, [])

  const ofertaSel = estado.ofertas.find((o) => o.id === form.ofertaId)
  const bloqueio = useMemo(() => {
    if (!meuParceiro) return 'Seu cadastro ainda não foi vinculado ao programa. Fale com a gestão.'
    if (meuParceiro.status !== 'Ativo') return 'Seu cadastro não está ativo. Fale com a gestão.'
    if (!ofertaSel) return null
    if (!ofertaSel.aceita) return 'A oferta ' + ofertaSel.nome + ' não aceita programa de parceria.'
    if (!ofertaSel.niveis.includes(meuParceiro.nivel)) {
      return (
        'A oferta ' +
        ofertaSel.nome +
        ' não autoriza o seu nível (' +
        meuParceiro.nivel +
        '). ' +
        sfmEscopoTexto(meuParceiro.nivel)
      )
    }
    return null
  }, [meuParceiro, ofertaSel])

  // Duplicidade 30 dias: mesmo parceiro, mesmo comprador, mesma oferta e valor.
  const duplicidade = useMemo(() => {
    if (!meuParceiro || !ofertaSel) return null
    const valorCents = Math.round(Number(form.valor || 0) * 100)
    if (!(valorCents > 0) || !form.emailComprador.trim()) return null
    const limite = new Date()
    limite.setDate(limite.getDate() - 30)
    const dLimite = limite.toISOString().slice(0, 10)
    const dup = estado.solicitacoes.find(
      (s) =>
        s.parceiroId === meuParceiro.id &&
        s.ofertaId === ofertaSel.id &&
        s.valorCents === valorCents &&
        (s.emailComprador || '').toLowerCase() === form.emailComprador.trim().toLowerCase() &&
        (s.created || '').slice(0, 10) >= dLimite &&
        s.situacao !== 'Recusada' &&
        s.situacao !== 'Cancelada',
    )
    if (!dup) return null
    return (
      'Já existe pedido seu para esta oferta, com o mesmo comprador e valor, enviado em ' +
      sfmFmtData((dup.created || '').slice(0, 10)) +
      '. Confira antes de enviar novamente.'
    )
  }, [estado.solicitacoes, meuParceiro, ofertaSel, form.valor, form.emailComprador])

  async function enviarPedido() {
    if (bloqueio) {
      toast({ title: bloqueio, variant: 'destructive' })
      return
    }
    if (!ofertaSel) {
      toast({ title: 'Selecione a oferta.', variant: 'destructive' })
      return
    }
    if (!form.nomeComprador.trim()) {
      toast({ title: 'Informe o nome do comprador.', variant: 'destructive' })
      return
    }
    if (!form.emailComprador.trim()) {
      toast({ title: 'Informe o e-mail do comprador.', variant: 'destructive' })
      return
    }
    if (!form.telefoneComprador.trim()) {
      toast({ title: 'Informe o telefone do comprador.', variant: 'destructive' })
      return
    }
    const valorCents = Math.round(Number(form.valor || 0) * 100)
    if (!(valorCents > 0)) {
      toast({ title: 'Informe o valor da venda.', variant: 'destructive' })
      return
    }
    if (duplicidade) {
      toast({ title: duplicidade + ' Confira antes de enviar.', variant: 'destructive' })
      return
    }
    if (!meuParceiro) return
    const nova = sfmCriarSolicitacao({
      parceiroId: meuParceiro.id,
      ofertaId: ofertaSel.id,
      dataPrevista: form.dataPrevista,
      valorCents,
      forma: form.forma,
      parcelas: form.forma === 'Parcelado' ? Number(form.parcelas || 1) : undefined,
      nomeComprador: form.nomeComprador,
      emailComprador: form.emailComprador,
      telefoneComprador: form.telefoneComprador,
      docComprador: form.docComprador,
      empresa: form.empresa,
      obs: form.obs,
      autor: meuParceiro.nome,
    })
    setEstado({ ...estado, solicitacoes: [nova, ...estado.solicitacoes] })
    try {
      await sfmSalvarRegistro(SFM_COLECOES.solicitacoes, nova)
      toast({
        title:
          'Pedido enviado. A venda só é efetivada após o recebimento confirmado pelo admin, e a comissão passa a contar a partir dessa confirmação.',
      })
      setForm({
        ofertaId: '',
        dataPrevista: sfmHoje(),
        valor: '',
        forma: 'Pix',
        parcelas: '1',
        nomeComprador: '',
        emailComprador: '',
        telefoneComprador: '',
        docComprador: '',
        empresa: '',
        obs: '',
      })
      setAba('Pedidos de venda')
    } catch (e) {
      toast({
        title: 'Erro ao enviar: ' + (e instanceof Error ? e.message : String(e)),
        variant: 'destructive',
      })
    }
  }

  function copiarResumo(ofertaId: string) {
    const o = estado.ofertas.find((x) => x.id === ofertaId)
    if (!o) return
    const f = o.ficha
    const txt = [
      'Oferta: ' + o.nome,
      'Promessa: ' + (f.promessa || ''),
      'O que está incluído: ' + (f.incluido || []).join('; '),
      'Investimento: ' + sfmFmtBRL(o.precoCents),
      'Formas de pagamento: ' + (f.formasPagamento || 'Pix, cartão ou boleto'),
      'Garantia: ' + (f.garantiaDias || 0) + ' dias',
      'O que não pode ser dito: ' +
        (f.pontosAtencao || 'Nada além do que está na página de vendas.'),
    ].join('\n')
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(txt).catch(() => {})
    toast({ title: 'Resumo da oferta copiado.' })
  }

  if (carregando) {
    return <div className="py-16 text-center text-sm text-muted-foreground">Carregando...</div>
  }

  return (
    <div className="mx-auto max-w-4xl space-y-4 px-4 py-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: '#6b5427' }}>
          Área do parceiro
        </p>
        <h1 className="text-2xl font-bold" style={{ color: '#0f2740' }}>
          Pedidos de venda
        </h1>
        <p className="text-sm text-muted-foreground">
          {meuParceiro
            ? meuParceiro.nome + ' · nível ' + meuParceiro.nivel
            : 'Cadastro não vinculado'}
        </p>
        <p className="text-xs text-muted-foreground">
          A venda só é efetivada após o recebimento confirmado pelo admin. A comissão passa a contar
          a partir dessa confirmação.
        </p>
      </div>

      <Tabs value={aba} onValueChange={setAba}>
        <TabsList className="flex-wrap h-auto">
          {ABAS_PARCEIRO.map((a) => (
            <TabsTrigger key={a} value={a}>
              {a}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {aba === 'Pedidos de venda' && (
        <div className="space-y-4">
          {meuParceiro && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base" style={{ color: '#0f2740' }}>
                  Solicitar venda
                </CardTitle>
                <p className="text-xs text-muted-foreground">
                  Envio do pedido. Não gera venda nem comissão: o admin analisa, envia o link e
                  confirma o recebimento.
                </p>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1 sm:col-span-2">
                    <Label>Oferta</Label>
                    <Select
                      value={form.ofertaId || 'nenhuma'}
                      onValueChange={(v) =>
                        setForm({ ...form, ofertaId: v === 'nenhuma' ? '' : v })
                      }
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
                    <Label htmlFor="sfm-pd-data">Data prevista da venda</Label>
                    <Input
                      id="sfm-pd-data"
                      type="date"
                      value={form.dataPrevista}
                      onChange={(e) => setForm({ ...form, dataPrevista: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="sfm-pd-valor">Valor da venda (R$)</Label>
                    <Input
                      id="sfm-pd-valor"
                      type="number"
                      step="0.01"
                      min="0"
                      inputMode="decimal"
                      value={form.valor}
                      onChange={(e) => setForm({ ...form, valor: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="sfm-pd-forma">Forma de pagamento pretendida</Label>
                    <Input
                      id="sfm-pd-forma"
                      value={form.forma}
                      onChange={(e) => setForm({ ...form, forma: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="sfm-pd-parcelas">Número de parcelas (quando parcelado)</Label>
                    <Input
                      id="sfm-pd-parcelas"
                      type="number"
                      min="1"
                      inputMode="numeric"
                      value={form.parcelas}
                      onChange={(e) => setForm({ ...form, parcelas: e.target.value })}
                      disabled={form.forma !== 'Parcelado'}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="sfm-pd-nome">Nome do comprador</Label>
                    <Input
                      id="sfm-pd-nome"
                      autoComplete="off"
                      value={form.nomeComprador}
                      onChange={(e) => setForm({ ...form, nomeComprador: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="sfm-pd-email">E-mail do comprador</Label>
                    <Input
                      id="sfm-pd-email"
                      type="email"
                      autoComplete="off"
                      value={form.emailComprador}
                      onChange={(e) => setForm({ ...form, emailComprador: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="sfm-pd-tel">Telefone do comprador</Label>
                    <Input
                      id="sfm-pd-tel"
                      type="tel"
                      autoComplete="off"
                      value={form.telefoneComprador}
                      onChange={(e) => setForm({ ...form, telefoneComprador: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="sfm-pd-doc">Documento do comprador (quando PJ)</Label>
                    <Input
                      id="sfm-pd-doc"
                      inputMode="numeric"
                      autoComplete="off"
                      value={form.docComprador}
                      onChange={(e) => setForm({ ...form, docComprador: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="sfm-pd-empresa">Empresa</Label>
                    <Input
                      id="sfm-pd-empresa"
                      autoComplete="off"
                      value={form.empresa}
                      onChange={(e) => setForm({ ...form, empresa: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1 sm:col-span-2">
                    <Label htmlFor="sfm-pd-obs">Observações</Label>
                    <Textarea
                      id="sfm-pd-obs"
                      rows={2}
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
                {duplicidade && (
                  <p className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-800">
                    {duplicidade}
                  </p>
                )}
                <Button onClick={enviarPedido} disabled={!!bloqueio}>
                  Enviar pedido
                </Button>
              </CardContent>
            </Card>
          )}

          {meusPedidos.length === 0 ? (
            <p className="rounded-lg border border-dashed px-3 py-8 text-center text-sm text-muted-foreground">
              Nenhum pedido seu ainda. Preencha o formulário acima para enviar o primeiro.
            </p>
          ) : (
            meusPedidos.map((s: SfmSolicitacao) => (
              <Card key={s.id}>
                <CardHeader className="pb-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <CardTitle className="text-base" style={{ color: '#0f2740' }}>
                      {estado.ofertas.find((o) => o.id === s.ofertaId)?.nome || 'Oferta removida'}
                    </CardTitle>
                    <SfmBadgeSituacao situacao={s.situacao} />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Enviado em {sfmFmtData((s.created || '').slice(0, 10))} ·{' '}
                    {sfmFmtBRL(s.valorCents)} · {s.forma}
                  </p>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  <p className="font-medium" style={{ color: '#0f2740' }}>
                    {sfmProximoPasso(s)}
                  </p>
                  <SfmTimeline s={s} />
                  {s.linkPagamento && s.situacao === 'Link de pagamento enviado' && (
                    <p className="text-xs break-all text-muted-foreground">
                      Link de pagamento: {s.linkPagamento} · válido até {sfmFmtData(s.validadeLink)}
                    </p>
                  )}
                  {s.recusa && <p className="text-xs text-red-800">Recusada: {s.recusa.motivo}</p>}
                  {s.cancelamento && (
                    <p className="text-xs text-red-800">Cancelada: {s.cancelamento.motivo}</p>
                  )}
                  {(s.historico || []).length > 0 && (
                    <details className="text-xs text-muted-foreground">
                      <summary className="cursor-pointer font-medium">Histórico</summary>
                      <div className="mt-1 space-y-1">
                        {s.historico.map((h, i) => (
                          <p key={i} className="border-l-2 pl-2" style={{ borderColor: '#b08d4f' }}>
                            <strong>{h.acao}</strong> em {h.data}
                            {h.motivo ? ': ' + h.motivo : ''}
                          </p>
                        ))}
                      </div>
                    </details>
                  )}
                  {s.situacao !== 'Recebido' &&
                    s.situacao !== 'Recusada' &&
                    s.situacao !== 'Cancelada' && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={async () => {
                          if (
                            !window.confirm(
                              'Cancelar este pedido? Informe o motivo na conversa com a gestão.',
                            )
                          )
                            return
                          const motivo = window.prompt('Motivo do cancelamento:')
                          if (!motivo?.trim()) {
                            toast({
                              title: 'Informe o motivo do cancelamento.',
                              variant: 'destructive',
                            })
                            return
                          }
                          const atualizada: SfmSolicitacao = {
                            ...s,
                            situacao: 'Cancelada',
                            cancelamento: { motivo, data: new Date().toLocaleString('pt-BR') },
                            historico: [
                              ...(s.historico || []),
                              {
                                data: new Date().toLocaleString('pt-BR'),
                                acao: 'Cancelada pelo parceiro',
                                motivo,
                                autor: meuParceiro?.nome || 'Parceiro',
                              },
                            ],
                          }
                          setEstado({
                            ...estado,
                            solicitacoes: estado.solicitacoes.map((x) =>
                              x.id === s.id ? atualizada : x,
                            ),
                          })
                          await sfmSalvarRegistro(SFM_COLECOES.solicitacoes, atualizada)
                          toast({ title: 'Pedido cancelado.' })
                        }}
                      >
                        Cancelar pedido
                      </Button>
                    )}
                </CardContent>
              </Card>
            ))
          )}
        </div>
      )}

      {aba === 'Ofertas' && (
        <div className="space-y-4">
          {estado.ofertas
            .filter((o) => o.aceita && meuParceiro && o.niveis.includes(meuParceiro.nivel))
            .map((o) => (
              <Card key={o.id}>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base" style={{ color: '#0f2740' }}>
                    {o.nome}
                  </CardTitle>
                  <p className="text-xs text-muted-foreground">
                    {o.tipo} · {sfmFmtBRL(o.precoCents)}
                    {o.ficha.promessa ? ' · ' + o.ficha.promessa : ''}
                  </p>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-2">
                  <Button variant="outline" size="sm" onClick={() => setFicha(o.id)}>
                    Ver ficha da oferta
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => copiarResumo(o.id)}>
                    Copiar resumo da oferta
                  </Button>
                </CardContent>
              </Card>
            ))}
          {estado.ofertas.filter(
            (o) => o.aceita && meuParceiro && o.niveis.includes(meuParceiro.nivel),
          ).length === 0 && (
            <p className="rounded-lg border border-dashed px-3 py-8 text-center text-sm text-muted-foreground">
              Nenhuma oferta autorizada para o seu nível ainda. Fale com a gestão.
            </p>
          )}
        </div>
      )}

      {aba === 'Conta corrente' && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base" style={{ color: '#0f2740' }}>
              Conta corrente
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              Lançamentos da sua conta. Nada aparece antes do recebimento confirmado.
            </p>
          </CardHeader>
          <CardContent>
            {meuExtrato.length === 0 ? (
              <p className="rounded-lg border border-dashed px-3 py-8 text-center text-sm text-muted-foreground">
                Sem lançamentos ainda. O primeiro entra quando o admin confirmar o recebimento de
                uma venda sua.
              </p>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-xs uppercase tracking-wide text-muted-foreground">
                    <th className="py-2 pr-3">Data</th>
                    <th className="py-2 pr-3">Descrição</th>
                    <th className="py-2 text-right">Valor</th>
                  </tr>
                </thead>
                <tbody>
                  {(() => {
                    let saldo = 0
                    return meuExtrato.map((e) => {
                      saldo += e.valorCents
                      return (
                        <tr key={e.id} className="border-b">
                          <td className="py-2 pr-3">{sfmFmtData(e.data)}</td>
                          <td className="py-2 pr-3">{e.descricao}</td>
                          <td
                            className={
                              'py-2 text-right ' +
                              (e.valorCents < 0 ? 'text-red-700' : 'text-green-800')
                            }
                          >
                            {sfmFmtBRL(e.valorCents)}
                            <span className="block text-xs text-muted-foreground">
                              Saldo: {sfmFmtBRL(saldo)}
                            </span>
                          </td>
                        </tr>
                      )
                    })
                  })()}
                </tbody>
              </table>
            )}
          </CardContent>
        </Card>
      )}

      {aba === 'Regulamento' && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base" style={{ color: '#0f2740' }}>
              Regulamento do programa
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {SFM_NIVEL.map((n) => {
              const cursos = estado.regras.cursos[n] ?? 0
              const srv = estado.regras.servicos[n]
              return (
                <p key={n}>
                  <strong style={{ color: '#0f2740' }}>{n}:</strong>{' '}
                  {cursos.toLocaleString('pt-BR')}% em cursos e{' '}
                  {(srv?.pct ?? 0).toLocaleString('pt-BR')}% em serviços, com teto de{' '}
                  {sfmFmtBRL(srv?.tetoCents ?? 0)} por venda.
                </p>
              )
            })}
            <p className="text-xs text-muted-foreground">
              A comissão passa a contar a partir do recebimento confirmado pelo admin. O saque
              mínimo é {sfmFmtBRL(estado.regras.saqueMinCents)}. A taxa de processamento hoje é
              zero.
            </p>
          </CardContent>
        </Card>
      )}

      <Dialog open={!!ficha} onOpenChange={(o) => !o && setFicha(null)}>
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Ficha da oferta</DialogTitle>
          </DialogHeader>
          {(() => {
            const o = estado.ofertas.find((x) => x.id === ficha)
            if (!o) return null
            return <SfmFichaOferta oferta={o} leitura />
          })()}
          <DialogFooter>
            <Button variant="outline" onClick={() => setFicha(null)}>
              Fechar
            </Button>
            {ficha && (
              <Button variant="outline" onClick={() => copiarResumo(ficha)}>
                Copiar resumo da oferta
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
