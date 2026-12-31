// SFM | Admin: Links de indicação (gerador com bloqueio por escopo do nível)
// e Painel com KPIs, ranking e fila de pendências.
import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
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
  sfmCalcularVenda,
  sfmEscopoTexto,
  sfmFmtBRL,
  sfmFmtData,
  sfmHoje,
  type SfmEstado,
  type SfmLink,
} from '@/lib/sfm'

export function SfmLinks({
  estado,
  onSave,
}: {
  estado: SfmEstado
  onSave: (estado: SfmEstado, msg: string) => Promise<void>
}) {
  const [parceiroId, setParceiroId] = useState('')
  const [ofertaId, setOfertaId] = useState('')

  const parceiro = estado.parceiros.find((p) => p.id === parceiroId)
  const oferta = estado.ofertas.find((o) => o.id === ofertaId)

  const bloqueio = useMemo(() => {
    if (!parceiro || !oferta) return null
    if (parceiro.status !== 'Ativo') return 'Só parceiros ativos podem gerar links.'
    if (!oferta.aceita) return 'A oferta ' + oferta.nome + ' não aceita programa de parceria.'
    if (!oferta.niveis.includes(parceiro.nivel)) {
      return (
        'A oferta ' +
        oferta.nome +
        ' não autoriza o nível ' +
        parceiro.nivel +
        '. ' +
        sfmEscopoTexto(parceiro.nivel)
      )
    }
    return null
  }, [parceiro, oferta])

  function urlLink() {
    if (!parceiro || !oferta) return ''
    const camp = oferta.nome
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^A-Za-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
    const base = (oferta.ficha?.paginaVendas || 'https://f7training.com.br/oferta').split('?')[0]
    return (
      base +
      '?ref=' +
      encodeURIComponent(parceiro.codigo) +
      '&utm_source=parceiro&utm_medium=indicacao&utm_campaign=' +
      encodeURIComponent(camp)
    )
  }

  const nomeOferta = (id: string) =>
    estado.ofertas.find((o) => o.id === id)?.nome || 'Oferta removida'
  const nomeParceiro = (id: string) =>
    estado.parceiros.find((p) => p.id === id)?.nome || 'Parceiro removido'

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base" style={{ color: '#0f2740' }}>
              Gerador de link
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              Combine um parceiro ativo com uma oferta que aceite parceria e autorize o nível dele.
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
                  <SelectValue placeholder="Selecione um parceiro ativo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="nenhum" disabled>
                    Selecione um parceiro ativo
                  </SelectItem>
                  {estado.parceiros.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.nome} ({p.nivel})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Oferta</Label>
              <Select
                value={ofertaId || 'nenhuma'}
                onValueChange={(v) => setOfertaId(v === 'nenhuma' ? '' : v)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione uma oferta" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="nenhuma" disabled>
                    Selecione uma oferta
                  </SelectItem>
                  {estado.ofertas.map((o) => (
                    <SelectItem key={o.id} value={o.id}>
                      {o.nome}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {bloqueio && (
              <p className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800">
                {bloqueio}
              </p>
            )}
            {parceiro && oferta && !bloqueio && (
              <div
                className="rounded-lg border bg-muted/40 p-3 text-xs break-all font-mono"
                style={{ color: '#0f2740' }}
              >
                {urlLink()}
              </div>
            )}
            <Button
              disabled={!parceiro || !oferta || !!bloqueio}
              onClick={async () => {
                const dup = estado.links.find(
                  (l) => l.parceiroId === parceiro!.id && l.ofertaId === oferta!.id && !l.revogado,
                )
                if (dup) {
                  toast({
                    title: 'Já existe um link ativo para este parceiro e oferta.',
                    variant: 'destructive',
                  })
                  return
                }
                const link: SfmLink = {
                  id: 'lk-' + Date.now().toString(36),
                  parceiroId: parceiro!.id,
                  ofertaId: oferta!.id,
                  url: urlLink(),
                  cupom: parceiro!.codigo + '10',
                  data: sfmHoje(),
                  revogado: false,
                  created: new Date().toISOString(),
                }
                await onSave(
                  { ...estado, links: [link, ...estado.links] },
                  'Link gerado e registrado no histórico.',
                )
              }}
            >
              Gerar e registrar link
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base" style={{ color: '#0f2740' }}>
              Histórico de links gerados
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              Revogar um link bloqueia novas vendas por ele e mantém as já registradas.
            </p>
          </CardHeader>
          <CardContent>
            {estado.links.length === 0 ? (
              <p className="rounded-lg border border-dashed px-3 py-6 text-center text-sm text-muted-foreground">
                Nenhum link gerado ainda. Escolha um parceiro ativo e uma oferta acima.
              </p>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-xs uppercase tracking-wide text-muted-foreground">
                    <th className="py-2 pr-3">Data</th>
                    <th className="py-2 pr-3">Parceiro</th>
                    <th className="py-2 pr-3">Oferta</th>
                    <th className="py-2 pr-3">Cupom</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {estado.links.map((l) => (
                    <tr
                      key={l.id}
                      className={
                        'border-b ' + (l.revogado ? 'text-muted-foreground line-through' : '')
                      }
                    >
                      <td className="py-2 pr-3">{sfmFmtData(l.data)}</td>
                      <td className="py-2 pr-3">{nomeParceiro(l.parceiroId)}</td>
                      <td className="py-2 pr-3">{nomeOferta(l.ofertaId)}</td>
                      <td className="py-2 pr-3 font-mono">{l.cupom}</td>
                      <td className="py-2 pr-3">{l.revogado ? 'Revogado' : 'Ativo'}</td>
                      <td className="py-2">
                        {!l.revogado && (
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={async () => {
                              if (
                                !window.confirm(
                                  'O link deixará de aceitar novas vendas. As vendas já registradas são mantidas. Confirmar?',
                                )
                              )
                                return
                              await onSave(
                                {
                                  ...estado,
                                  links: estado.links.map((x) =>
                                    x.id === l.id ? { ...x, revogado: true } : x,
                                  ),
                                },
                                'Link revogado.',
                              )
                            }}
                          >
                            Revogar
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

export function SfmPainelAdmin({
  estado,
  onIrParaSolicitacoes,
}: {
  estado: SfmEstado
  onIrParaSolicitacoes: () => void
}) {
  const confirmadas = estado.vendas.filter((v) => v.status === 'Confirmada')
  const totalVendido = confirmadas.reduce((s, v) => s + v.valorCents, 0)
  const gerada = estado.comissoes
    .filter((c) => c.status !== 'Cancelada')
    .reduce((s, c) => s + c.comissaoCents, 0)
  const aPagar = estado.comissoes
    .filter((c) => c.status === 'Liberada')
    .reduce((s, c) => s + c.comissaoCents, 0)
  const paga = estado.comissoes
    .filter((c) => c.status === 'Paga')
    .reduce((s, c) => s + c.comissaoCents, 0)

  const fila = useMemo(() => {
    const hoje = sfmHoje()
    return [
      ['Candidaturas em análise', estado.parceiros.filter((p) => p.status === 'Pendente').length],
      [
        'Solicitações aguardando análise',
        estado.solicitacoes.filter((s) => s.situacao === 'Enviada').length,
      ],
      [
        'Links enviados sem pagamento informado',
        estado.solicitacoes.filter((s) => s.situacao === 'Link de pagamento enviado').length,
      ],
      [
        'Links vencidos',
        estado.solicitacoes.filter(
          (s) =>
            s.situacao === 'Link de pagamento enviado' && s.validadeLink && s.validadeLink < hoje,
        ).length,
      ],
      [
        'Pagamentos informados aguardando conferência',
        estado.solicitacoes.filter((s) => s.situacao === 'Pagamento informado').length,
      ],
      [
        'Comissões liberadas sem pagamento em lote',
        estado.comissoes.filter((c) => c.status === 'Liberada').length,
      ],
    ] as [string, number][]
  }, [estado])

  const ranking = useMemo(() => {
    return estado.parceiros
      .map((p) => ({
        nome: p.nome,
        nivel: p.nivel,
        tot: estado.vendas
          .filter((v) => v.parceiroId === p.id && v.status === 'Confirmada')
          .reduce((s, v) => s + v.valorCents, 0),
      }))
      .filter((r) => r.tot > 0)
      .sort((a, b) => b.tot - a.tot)
      .slice(0, 5)
  }, [estado.parceiros, estado.vendas])

  const maiorRank = ranking[0]?.tot || 1

  // Nenhuma solicitação sem Recebido entra em total vendido ou comissão.
  const pendentes = estado.solicitacoes.filter((s) => s.situacao !== 'Recebido').length

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ['Total vendido', sfmFmtBRL(totalVendido), 'Vendas confirmadas'],
          ['Comissões geradas', sfmFmtBRL(gerada), 'Soma das não canceladas'],
          ['Comissões a pagar', sfmFmtBRL(aPagar), 'Liberadas e não pagas'],
          ['Comissões pagas', sfmFmtBRL(paga), 'Já quitadas em lotes'],
        ].map(([k, v, cap]) => (
          <Card key={k}>
            <CardContent className="pt-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {k}
              </p>
              <p className="text-xl font-bold" style={{ color: '#0f2740' }}>
                {v}
              </p>
              <p className="text-xs text-muted-foreground">{cap}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base" style={{ color: '#0f2740' }}>
              Fila de pendências
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              Itens que exigem ação da equipe administrativa.
            </p>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {fila.map(([label, n]) => (
              <div
                key={label}
                className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2"
              >
                <span>{label}</span>
                <span
                  className="rounded-full px-2 py-0.5 text-xs font-semibold"
                  style={{
                    background: n > 0 ? '#f7f0e1' : '#eef2f7',
                    color: n > 0 ? '#6b5427' : '#64748b',
                  }}
                >
                  {n}
                </span>
              </div>
            ))}
            <Button size="sm" onClick={onIrParaSolicitacoes}>
              Abrir solicitações de venda
            </Button>
            <p className="text-xs text-muted-foreground">
              {pendentes} solicitação(ões) em andamento. Nada delas entra em total vendido,
              comissões, rankings ou tetos antes do Recebido.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base" style={{ color: '#0f2740' }}>
              Ranking dos cinco parceiros que mais venderam
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              Soma das vendas confirmadas por parceiro.
            </p>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {ranking.length === 0 ? (
              <p className="rounded-lg border border-dashed px-3 py-6 text-center text-muted-foreground">
                Nenhuma venda confirmada ainda.
              </p>
            ) : (
              ranking.map((r, i) => (
                <div key={r.nome} className="rounded-lg border px-3 py-2">
                  <div className="flex items-center justify-between gap-3">
                    <span>
                      <strong>
                        {i + 1}. {r.nome}
                      </strong>{' '}
                      <span className="text-xs text-muted-foreground">{r.nivel}</span>
                    </span>
                    <span className="font-medium">{sfmFmtBRL(r.tot)}</span>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: Math.round((r.tot / maiorRank) * 100) + '%',
                        background: i === 0 ? '#b08d4f' : '#0f2740',
                      }}
                    />
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base" style={{ color: '#0f2740' }}>
            Conta corrente consolidada
          </CardTitle>
          <p className="text-xs text-muted-foreground">
            Saldo acumulado por parceiro, como o parceiro vê na área dele.
          </p>
        </CardHeader>
        <CardContent>
          {(() => {
            const linhas = estado.parceiros
              .map((p) => {
                const eventos = estado.extrato.filter((e) => e.parceiroId === p.id)
                const saldo = eventos.reduce((s, e) => s + e.valorCents, 0)
                return { nome: p.nome, nivel: p.nivel, saldo, eventos: eventos.length }
              })
              .filter((l) => l.eventos > 0)
            if (linhas.length === 0) {
              return (
                <p className="rounded-lg border border-dashed px-3 py-6 text-center text-sm text-muted-foreground">
                  Sem lançamentos na conta corrente ainda. O primeiro lançamento entra com o clique
                  Recebido.
                </p>
              )
            }
            return (
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-xs uppercase tracking-wide text-muted-foreground">
                    <th className="py-2 pr-3">Parceiro</th>
                    <th className="py-2 pr-3">Nível</th>
                    <th className="py-2 pr-3 text-right">Lançamentos</th>
                    <th className="py-2 text-right">Saldo</th>
                  </tr>
                </thead>
                <tbody>
                  {linhas.map((l) => (
                    <tr key={l.nome} className="border-b">
                      <td className="py-2 pr-3">{l.nome}</td>
                      <td className="py-2 pr-3">{l.nivel}</td>
                      <td className="py-2 pr-3 text-right">{l.eventos}</td>
                      <td className="py-2 text-right">{sfmFmtBRL(l.saldo)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )
          })()}
        </CardContent>
      </Card>
    </div>
  )
}
