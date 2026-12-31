// SFM | Admin: Solicitações de venda em abas por situação, com a fila
// "Agir agora", link de pagamento, conferência de pagamento informado,
// clique Recebido, recusa e cancelamento. Linha de tempo visível sempre.
import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { toast } from '@/hooks/use-toast'
import { SfmBadgeSituacao, SfmDialogMotivo, SfmTimeline } from '@/components/sfm/SfmShared'
import {
  SFM_SITUACOES,
  sfmCalcularVenda,
  sfmFmtBRL,
  sfmFmtData,
  sfmHoje,
  type SfmEstado,
  type SfmSituacao,
  type SfmSolicitacao,
} from '@/lib/sfm'
import {
  sfmConfirmarRecebimento,
  sfmDuplicidade,
  sfmEstornarRecebido,
  sfmProximoPasso,
  sfmTransicao,
} from '@/lib/sfm-estado'

const ABAS: (SfmSituacao | 'Agir agora' | 'Recusada e canceladas')[] = [
  'Agir agora',
  'Enviada',
  'Em análise',
  'Link de pagamento enviado',
  'Pagamento informado',
  'Recebido',
  'Recusada e canceladas',
]

function vencido(s: SfmSolicitacao): boolean {
  return (
    s.situacao === 'Link de pagamento enviado' && !!s.validadeLink && s.validadeLink < sfmHoje()
  )
}

export function SfmSolicitacoes({
  estado,
  autor,
  onPersistir,
}: {
  estado: SfmEstado
  autor: string
  onPersistir: (opts: {
    solicitacao?: SfmSolicitacao
    estado?: SfmEstado
    msg: string
  }) => Promise<void>
}) {
  const [aba, setAba] = useState<string>('Agir agora')
  const [linkForm, setLinkForm] = useState<SfmSolicitacao | null>(null)
  const [pagForm, setPagForm] = useState<SfmSolicitacao | null>(null)
  const [confirmarRec, setConfirmarRec] = useState<SfmSolicitacao | null>(null)
  const [recusa, setRecusa] = useState<SfmSolicitacao | null>(null)
  const [cancela, setCancela] = useState<SfmSolicitacao | null>(null)
  const [pergunta, setPergunta] = useState<SfmSolicitacao | null>(null)
  const [resposta, setResposta] = useState<SfmSolicitacao | null>(null)
  const [camposLink, setCamposLink] = useState({ url: '', valor: '', forma: 'Pix', validade: '' })
  const [camposPag, setCamposPag] = useState({
    data: sfmHoje(),
    valor: '',
    forma: 'Pix',
    comprovante: '',
    just: '',
  })

  const contagem = useMemo(() => {
    const c: Record<string, number> = {}
    ABAS.forEach((a) => (c[a] = 0))
    estado.solicitacoes.forEach((s) => {
      if (s.situacao === 'Pagamento informado') c['Agir agora']++
      if (s.situacao === 'Recusada' || s.situacao === 'Cancelada') c['Recusada e canceladas']++
      else if (c[s.situacao] !== undefined) c[s.situacao]++
    })
    return c
  }, [estado.solicitacoes])

  const lista = useMemo(() => {
    let ls = [...estado.solicitacoes]
    if (aba === 'Agir agora') ls = ls.filter((s) => s.situacao === 'Pagamento informado')
    else if (aba === 'Recusada e canceladas')
      ls = ls.filter((s) => s.situacao === 'Recusada' || s.situacao === 'Cancelada')
    else ls = ls.filter((s) => s.situacao === aba)
    const ordem: Record<string, number> = {
      'Pagamento informado': 0,
      'Link de pagamento enviado': 1,
      'Em análise': 2,
      Enviada: 3,
      Recebido: 4,
      Recusada: 5,
      Cancelada: 6,
    }
    return ls.sort((a, b) => (ordem[a.situacao] ?? 9) - (ordem[b.situacao] ?? 9))
  }, [estado.solicitacoes, aba])

  function nomeOferta(id: string) {
    return estado.ofertas.find((o) => o.id === id)?.nome || 'Oferta removida'
  }
  function nomeParceiro(id: string) {
    return estado.parceiros.find((p) => p.id === id)?.nome || 'Parceiro removido'
  }
  function diasAberto(s: SfmSolicitacao): number {
    const ref = s.dataPrevista || (s.created || '').slice(0, 10)
    if (!ref) return 0
    const d1 = new Date(ref + 'T00:00:00')
    return Math.max(0, Math.round((Date.now() - d1.getTime()) / 86400000))
  }

  async function salvarLink() {
    if (!linkForm) return
    if (!camposLink.url.trim()) {
      toast({ title: 'Informe o endereço do link de pagamento.', variant: 'destructive' })
      return
    }
    const valorCents = Math.round(Number(camposLink.valor || 0) * 100)
    if (!(valorCents > 0)) {
      toast({ title: 'Informe o valor cobrado no link.', variant: 'destructive' })
      return
    }
    const nova = sfmTransicao({
      solicitacao: linkForm,
      novaSituacao: 'Link de pagamento enviado',
      autor,
      acao: 'Link de pagamento enviado',
      motivo:
        'Valor ' +
        sfmFmtBRL(valorCents) +
        ', forma ' +
        camposLink.forma +
        ', validade ' +
        sfmFmtData(camposLink.validade),
      patch: {
        linkPagamento: camposLink.url.trim(),
        valorCobradoCents: valorCents,
        formaLink: camposLink.forma,
        dataEnvioLink: sfmHoje(),
        validadeLink: camposLink.validade || undefined,
      },
    })
    await onPersistir({
      solicitacao: nova,
      msg: 'Link registrado. A partir de agora o pedido mostra Aguardando pagamento do cliente.',
    })
    setLinkForm(null)
  }

  async function salvarPagamentoInformado() {
    if (!pagForm) return
    const pagoCents = Math.round(Number(camposPag.valor || 0) * 100)
    if (!(pagoCents > 0)) {
      toast({ title: 'Informe o valor pago pelo cliente.', variant: 'destructive' })
      return
    }
    const cobrado = pagForm.valorCobradoCents || pagForm.valorCents
    const divergente = pagoCents !== cobrado
    if (divergente && !camposPag.just.trim()) {
      toast({
        title:
          'O valor informado diverge do valor cobrado no link. Escreva a justificativa da divergência.',
        variant: 'destructive',
      })
      return
    }
    const nova = sfmTransicao({
      solicitacao: pagForm,
      novaSituacao: 'Pagamento informado',
      autor,
      acao: 'Pagamento informado pelo cliente' + (divergente ? ' com divergência de valor' : ''),
      motivo:
        'Pago ' +
        sfmFmtBRL(pagoCents) +
        ' em ' +
        sfmFmtData(camposPag.data) +
        ', forma ' +
        camposPag.forma +
        (camposPag.comprovante ? ', comprovante ' + camposPag.comprovante : '') +
        (divergente
          ? '. Divergência: cobrado ' + sfmFmtBRL(cobrado) + '. Justificativa: ' + camposPag.just
          : ''),
      patch: {
        pagamento: {
          data: camposPag.data,
          valorCents: pagoCents,
          forma: camposPag.forma,
          comprovante: camposPag.comprovante,
        },
      },
    })
    await onPersistir({
      solicitacao: nova,
      msg: divergente
        ? 'Pagamento informado com divergência destacada. Confira antes de receber.'
        : 'Pagamento informado. Aguardando sua conferência no clique Recebido.',
    })
    setPagForm(null)
    setCamposPag({ data: sfmHoje(), valor: '', forma: 'Pix', comprovante: '', just: '' })
  }

  async function confirmarRecebido() {
    if (!confirmarRec) return
    const s = confirmarRec
    const oferta = estado.ofertas.find((o) => o.id === s.ofertaId)
    const parceiro = estado.parceiros.find((p) => p.id === s.parceiroId)
    if (!oferta || !parceiro) {
      toast({ title: 'Oferta ou parceiro da solicitação não encontrado.', variant: 'destructive' })
      return
    }
    // Bloqueio de duplicidade: já recebido não recebe de novo.
    if (s.situacao === 'Recebido') {
      toast({
        title: 'Esta solicitação já foi recebida. Não é possível receber duas vezes.',
        variant: 'destructive',
      })
      return
    }
    const valorCents = s.valorCobradoCents || s.valorCents
    const calc = sfmCalcularVenda({ regras: estado.regras, oferta, parceiro, valorCents })
    const r = sfmConfirmarRecebimento({ estado, solicitacao: s, autor, dataRecebimento: sfmHoje() })
    await onPersistir({
      estado: r.estado,
      solicitacao: r.solicitacao,
      msg:
        'Venda confirmada. Comissão ' +
        sfmFmtBRL(calc.comissaoCents) +
        ' em carência até ' +
        sfmFmtData(calc.comissaoCents > 0 ? r.comissao.dataLiberacao : sfmHoje()) +
        '. Kit de Condução liberado.',
    })
    setConfirmarRec(null)
  }

  return (
    <div className="space-y-4">
      <Tabs value={aba} onValueChange={setAba}>
        <TabsList className="flex-wrap h-auto">
          {ABAS.map((a) => (
            <TabsTrigger key={a} value={a}>
              {a}
              {contagem[a] ? ' (' + contagem[a] + ')' : ''}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {lista.length === 0 && (
        <Card>
          <CardContent className="py-8 text-center text-sm text-muted-foreground">
            {aba === 'Agir agora'
              ? 'Nenhum pagamento informado aguardando conferência. Quando o parceiro informar pagamento, o pedido entra nesta fila.'
              : 'Nenhuma solicitação nesta situação.'}
          </CardContent>
        </Card>
      )}

      {lista.map((s) => {
        const cobrado = s.valorCobradoCents || s.valorCents
        const pago = s.pagamento?.valorCents
        const divergente = pago !== undefined && pago !== cobrado
        return (
          <Card key={s.id} className={vencido(s) ? 'border-red-300 bg-red-50/50' : undefined}>
            <CardHeader className="pb-2">
              <div className="flex flex-wrap items-center gap-2">
                <CardTitle className="text-base" style={{ color: '#0f2740' }}>
                  {nomeOferta(s.ofertaId)}
                </CardTitle>
                <SfmBadgeSituacao situacao={s.situacao} />
                {vencido(s) && (
                  <span className="rounded-full border border-red-300 bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-800">
                    Link vencido em {sfmFmtData(s.validadeLink)}
                  </span>
                )}
                {divergente && (
                  <span className="rounded-full border border-amber-300 bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
                    Divergência de valor
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                {nomeParceiro(s.parceiroId)} · {sfmFmtBRL(cobrado)} · venda prevista{' '}
                {sfmFmtData(s.dataPrevista)} · {diasAberto(s)} dia(s) em aberto
                {pago !== undefined && ' · pago informado ' + sfmFmtBRL(pago)}
              </p>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <SfmTimeline s={s} />
              <p className="text-sm">{sfmProximoPasso(s)}</p>
              {s.linkPagamento && (
                <p className="text-xs break-all text-muted-foreground">
                  Link: {s.linkPagamento} · válido até {sfmFmtData(s.validadeLink)}
                </p>
              )}
              {s.perguntaAdmin && !s.respostaParceiro && (
                <p className="text-xs text-amber-800">
                  Pergunta aberta ao parceiro: {s.perguntaAdmin}
                </p>
              )}
              {s.perguntaAdmin && s.respostaParceiro && (
                <p className="text-xs text-muted-foreground">
                  Pergunta: {s.perguntaAdmin} · Resposta do parceiro: {s.respostaParceiro}
                </p>
              )}
              {(s.historico || []).length > 0 && (
                <details className="text-xs text-muted-foreground">
                  <summary className="cursor-pointer font-medium">
                    Histórico ({s.historico.length})
                  </summary>
                  <div className="mt-1 space-y-1">
                    {s.historico.map((h, i) => (
                      <p key={i} className="border-l-2 pl-2" style={{ borderColor: '#b08d4f' }}>
                        <strong>{h.acao}</strong> em {h.data}
                        {h.autor ? ' por ' + h.autor : ''}
                        {h.motivo ? ': ' + h.motivo : ''}
                      </p>
                    ))}
                  </div>
                </details>
              )}
              <div className="flex flex-wrap gap-2 pt-1">
                {s.situacao === 'Enviada' && (
                  <Button
                    size="sm"
                    onClick={async () => {
                      await onPersistir({
                        solicitacao: sfmTransicao({
                          solicitacao: s,
                          novaSituacao: 'Em análise',
                          autor,
                          acao: 'Análise assumida pela equipe',
                        }),
                        msg: 'Você assumiu a análise. Pode pedir informação complementar ao parceiro.',
                      })
                    }}
                  >
                    Assumir análise
                  </Button>
                )}
                {(s.situacao === 'Enviada' ||
                  s.situacao === 'Em análise' ||
                  s.situacao === 'Link de pagamento enviado') && (
                  <Button variant="outline" size="sm" onClick={() => setLinkForm(s)}>
                    {s.situacao === 'Link de pagamento enviado'
                      ? 'Reenviar link (nova validade)'
                      : 'Registrar link de pagamento'}
                  </Button>
                )}
                {(s.situacao === 'Link de pagamento enviado' || s.situacao === 'Em análise') && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setCamposPag({
                        data: sfmHoje(),
                        valor: String((s.valorCobradoCents || s.valorCents) / 100),
                        forma: s.formaLink || s.forma,
                        comprovante: '',
                        just: '',
                      })
                      setPagForm(s)
                    }}
                  >
                    Registrar pagamento informado
                  </Button>
                )}
                {s.situacao === 'Pagamento informado' && (
                  <Button size="sm" onClick={() => setConfirmarRec(s)}>
                    Recebido
                  </Button>
                )}
                {(s.situacao === 'Em análise' || s.situacao === 'Link de pagamento enviado') && (
                  <Button variant="destructive" size="sm" onClick={() => setRecusa(s)}>
                    Recusar
                  </Button>
                )}
                {s.situacao !== 'Recebido' &&
                  s.situacao !== 'Recusada' &&
                  s.situacao !== 'Cancelada' && (
                    <Button variant="outline" size="sm" onClick={() => setCancela(s)}>
                      Cancelar
                    </Button>
                  )}
                {s.situacao === 'Recebido' && (
                  <Button variant="destructive" size="sm" onClick={() => setCancela(s)}>
                    Estornar venda (cancelar após Recebido)
                  </Button>
                )}
                {(s.situacao === 'Em análise' || s.situacao === 'Link de pagamento enviado') && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setResposta(null)
                      setPergunta(s)
                    }}
                  >
                    Pedir informação complementar
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        )
      })}

      {/* Formulário de link de pagamento */}
      <Dialog open={!!linkForm} onOpenChange={(o) => !o && setLinkForm(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Registrar link de pagamento</DialogTitle>
            <DialogDescription>
              O envio do link ao comprador é ato do admin. Registre valor, forma e validade.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <Label htmlFor="sfm-link-url">Endereço do link</Label>
              <Input
                id="sfm-link-url"
                type="url"
                value={camposLink.url}
                onChange={(e) => setCamposLink({ ...camposLink, url: e.target.value })}
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1">
                <Label htmlFor="sfm-link-valor">Valor cobrado (R$)</Label>
                <Input
                  id="sfm-link-valor"
                  type="number"
                  step="0.01"
                  min="0"
                  value={camposLink.valor}
                  onChange={(e) => setCamposLink({ ...camposLink, valor: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="sfm-link-forma">Forma</Label>
                <Input
                  id="sfm-link-forma"
                  value={camposLink.forma}
                  onChange={(e) => setCamposLink({ ...camposLink, forma: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="sfm-link-validade">Validade</Label>
                <Input
                  id="sfm-link-validade"
                  type="date"
                  value={camposLink.validade}
                  onChange={(e) => setCamposLink({ ...camposLink, validade: e.target.value })}
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setLinkForm(null)}>
              Cancelar
            </Button>
            <Button onClick={salvarLink}>Salvar link</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Formulário de pagamento informado */}
      <Dialog open={!!pagForm} onOpenChange={(o) => !o && setPagForm(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Registrar pagamento informado</DialogTitle>
            <DialogDescription>
              Registra que o cliente informou pagamento. Não confirma nada e não gera comissão.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="sfm-pag-data">Data do pagamento informado</Label>
                <Input
                  id="sfm-pag-data"
                  type="date"
                  value={camposPag.data}
                  onChange={(e) => setCamposPag({ ...camposPag, data: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="sfm-pag-valor">Valor pago (R$)</Label>
                <Input
                  id="sfm-pag-valor"
                  type="number"
                  step="0.01"
                  min="0"
                  value={camposPag.valor}
                  onChange={(e) => setCamposPag({ ...camposPag, valor: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="sfm-pag-forma">Forma</Label>
                <Input
                  id="sfm-pag-forma"
                  value={camposPag.forma}
                  onChange={(e) => setCamposPag({ ...camposPag, forma: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="sfm-pag-comp">Comprovante (quando houver)</Label>
                <Input
                  id="sfm-pag-comp"
                  value={camposPag.comprovante}
                  onChange={(e) => setCamposPag({ ...camposPag, comprovante: e.target.value })}
                />
              </div>
            </div>
            {Number(camposPag.valor || 0) * 100 !==
              (pagForm?.valorCobradoCents || pagForm?.valorCents) && (
              <div className="space-y-1">
                <Label htmlFor="sfm-pag-just">
                  Justificativa da divergência de valor (obrigatória)
                </Label>
                <Textarea
                  id="sfm-pag-just"
                  rows={2}
                  value={camposPag.just}
                  onChange={(e) => setCamposPag({ ...camposPag, just: e.target.value })}
                />
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPagForm(null)}>
              Cancelar
            </Button>
            <Button onClick={salvarPagamentoInformado}>Registrar pagamento informado</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirmação do clique Recebido, com números */}
      <Dialog open={!!confirmarRec} onOpenChange={(o) => !o && setConfirmarRec(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirmar recebimento</DialogTitle>
            <DialogDescription>
              Este é o único evento que confirma a venda. Em um único passo: cria a venda
              Confirmada, a comissão em carência, lança na conta corrente e libera o Kit de
              Condução.
            </DialogDescription>
          </DialogHeader>
          {confirmarRec &&
            (() => {
              const oferta = estado.ofertas.find((o) => o.id === confirmarRec.ofertaId)
              const parceiro = estado.parceiros.find((p) => p.id === confirmarRec.parceiroId)
              const valorCents = confirmarRec.valorCobradoCents || confirmarRec.valorCents
              const calc =
                oferta && parceiro
                  ? sfmCalcularVenda({ regras: estado.regras, oferta, parceiro, valorCents })
                  : null
              const pago = confirmarRec.pagamento?.valorCents
              const divergente = pago !== undefined && pago !== valorCents
              return (
                <div className="space-y-2 text-sm">
                  {divergente && (
                    <p className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-amber-800">
                      Divergência: pago informado {sfmFmtBRL(pago || 0)} contra cobrado{' '}
                      {sfmFmtBRL(valorCents)}. Confira antes de confirmar.
                    </p>
                  )}
                  {[
                    ['Valor da venda', sfmFmtBRL(valorCents)],
                    ['Taxa de processamento', sfmFmtBRL(calc?.taxaCents ?? 0)],
                    ['Base de cálculo', sfmFmtBRL(calc?.baseCents ?? 0)],
                    [
                      'Percentual do nível (' + (calc?.nivel || '-') + ')',
                      (calc?.pct ?? 0).toLocaleString('pt-BR') + '%',
                    ],
                    ['Teto aplicado', calc?.tetoAplicado ? 'Sim' : 'Não'],
                    ['Comissão (com teto aplicado)', sfmFmtBRL(calc?.comissaoCents ?? 0)],
                    ['Data do recebimento', sfmFmtData(sfmHoje())],
                    [
                      'Data prevista de liberação',
                      calc && calc.comissaoCents > 0
                        ? sfmFmtData(
                            oferta?.carenciaDias
                              ? new Date(Date.now() + oferta.carenciaDias * 86400000)
                                  .toISOString()
                                  .slice(0, 10)
                              : sfmHoje(),
                          )
                        : 'Sem comissão',
                    ],
                  ].map(([k, v]) => (
                    <div key={k} className="flex justify-between gap-3 border-b border-dashed py-1">
                      <span className="text-muted-foreground">{k}</span>
                      <span className="font-medium">{v}</span>
                    </div>
                  ))}
                </div>
              )
            })()}
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmarRec(null)}>
              Cancelar
            </Button>
            <Button onClick={confirmarRecebido}>Confirmar recebimento</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <SfmDialogMotivo
        aberto={!!recusa}
        titulo="Recusar solicitação"
        texto="O motivo é obrigatório e fica registrado no histórico, visível ao parceiro."
        onCancelar={() => setRecusa(null)}
        onConfirmar={async (motivo) => {
          if (!recusa) return
          await onPersistir({
            solicitacao: sfmTransicao({
              solicitacao: recusa,
              novaSituacao: 'Recusada',
              autor,
              acao: 'Solicitação recusada',
              motivo,
              patch: { recusa: { motivo, data: new Date().toLocaleString('pt-BR') } },
            }),
            msg: 'Solicitação recusada com motivo registrado.',
          })
          setRecusa(null)
        }}
      />

      <SfmDialogMotivo
        aberto={!!cancela}
        titulo={
          cancela?.situacao === 'Recebido' ? 'Estornar venda confirmada' : 'Cancelar solicitação'
        }
        texto={
          cancela?.situacao === 'Recebido'
            ? 'Cancelamento depois de Recebido é estorno: a venda confirmada passa a Cancelada e a comissão é zerada (em carência) ou lançada como estorno negativo na conta corrente (já paga).'
            : 'Informe o motivo do cancelamento para o histórico.'
        }
        onCancelar={() => setCancela(null)}
        onConfirmar={async (motivo) => {
          if (!cancela) return
          if (cancela.situacao === 'Recebido') {
            const r = sfmEstornarRecebido({ estado, solicitacao: cancela, motivo, autor })
            await onPersistir({
              estado: r.estado,
              solicitacao: r.solicitacao,
              msg: 'Estorno registrado e conta corrente ajustada.',
            })
          } else {
            await onPersistir({
              solicitacao: sfmTransicao({
                solicitacao: cancela,
                novaSituacao: 'Cancelada',
                autor,
                acao: 'Solicitação cancelada',
                motivo,
                patch: { cancelamento: { motivo, data: new Date().toLocaleString('pt-BR') } },
              }),
              msg: 'Solicitação cancelada.',
            })
          }
          setCancela(null)
        }}
      />

      {/* Pedir informação complementar */}
      <Dialog open={!!pergunta} onOpenChange={(o) => !o && setPergunta(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Pedir informação complementar</DialogTitle>
            <DialogDescription>
              A pergunta fica visível ao parceiro na própria solicitação.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1">
            <Label htmlFor="sfm-pergunta">Pergunta</Label>
            <Textarea
              id="sfm-pergunta"
              rows={3}
              value={pergunta?.perguntaAdmin || ''}
              onChange={(e) =>
                pergunta && setPergunta({ ...pergunta, perguntaAdmin: e.target.value })
              }
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPergunta(null)}>
              Cancelar
            </Button>
            <Button
              onClick={async () => {
                if (!pergunta || !pergunta.perguntaAdmin?.trim()) {
                  toast({ title: 'Escreva a pergunta.', variant: 'destructive' })
                  return
                }
                await onPersistir({
                  solicitacao: sfmTransicao({
                    solicitacao: pergunta,
                    novaSituacao:
                      pergunta.situacao === 'Enviada' ? 'Em análise' : pergunta.situacao,
                    autor,
                    acao: 'Pergunta de complemento enviada',
                    motivo: pergunta.perguntaAdmin,
                    patch: { perguntaAdmin: pergunta.perguntaAdmin },
                  }),
                  msg: 'Pergunta registrada. O parceiro vê na própria solicitação.',
                })
                setPergunta(null)
              }}
            >
              Enviar pergunta
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Resposta do parceiro a uma pergunta aberta (também acessível ao admin conferir) */}
      {resposta && (
        <SfmDialogMotivo
          aberto
          titulo="Registrar resposta do parceiro"
          texto={resposta.perguntaAdmin || ''}
          onCancelar={() => setResposta(null)}
          onConfirmar={async (texto) => {
            await onPersistir({
              solicitacao: sfmTransicao({
                solicitacao: resposta,
                novaSituacao: resposta.situacao,
                autor,
                acao: 'Resposta do parceiro registrada',
                motivo: texto,
                patch: { respostaParceiro: texto },
              }),
              msg: 'Resposta registrada.',
            })
            setResposta(null)
          }}
        />
      )}
    </div>
  )
}

// Duplicidade 30 dias: conferência usada ao criar pedido (área do parceiro).
export function conferirDuplicidade(
  estado: SfmEstado,
  atual: { parceiroId: string; ofertaId: string; valorCents: number; dataPrevista: string },
): string | null {
  const dup = sfmDuplicidade({
    solicitacoes: estado.solicitacoes,
    atual: { id: '', ...atual },
    dataPrevista: atual.dataPrevista,
  })
  if (!dup) return null
  const oferta = estado.ofertas.find((o) => o.id === dup.ofertaId)?.nome || 'oferta'
  return (
    'Já existe pedido do mesmo parceiro para ' +
    oferta +
    ', com o mesmo comprador e valor, dentro de 30 dias (' +
    sfmFmtData(dup.dataPrevista) +
    '). Confira antes de enviar.'
  )
}
