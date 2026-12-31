// SFM | Back-office do admin: visão geral do programa.
import { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { SfmBadgeSituacao, SfmBadgeStatusComissao } from '@/components/sfm/SfmShared'
import { sfmAtualizarCarencias } from '@/lib/sfm-estado'
import { sfmFmtBRL, sfmFmtData, type SfmEstado } from '@/lib/sfm'

export function SfmPainel({ estado }: { estado: SfmEstado }) {
  const [pronto, setPronto] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setPronto(true), 50)
    return () => clearTimeout(t)
  }, [])

  const e = sfmAtualizarCarencias(estado)
  const confirmadas = e.vendas.filter((v) => v.status === 'Confirmada')
  const totalVendido = confirmadas.reduce((s, v) => s + v.valorCents, 0)
  const gerada = e.comissoes
    .filter((c) => c.status !== 'Cancelada')
    .reduce((s, c) => s + c.comissaoCents, 0)
  const liberada = e.comissoes
    .filter((c) => c.status === 'Liberada')
    .reduce((s, c) => s + c.comissaoCents, 0)
  const paga = e.comissoes
    .filter((c) => c.status === 'Paga')
    .reduce((s, c) => s + c.comissaoCents, 0)
  const carencia = e.comissoes
    .filter((c) => c.status === 'Em carência')
    .reduce((s, c) => s + c.comissaoCents, 0)

  const solicitacoesAbertas = e.solicitacoes.filter(
    (s) => !['Recebido', 'Recusada', 'Cancelada'].includes(s.situacao),
  )
  const aguardandoAnalise = e.solicitacoes.filter((s) => s.situacao === 'Enviada')
  const linksVencidos = e.solicitacoes.filter((s) => {
    if (s.situacao !== 'Link de pagamento enviado' || !s.validadeLink) return false
    return s.validadeLink < new Date().toISOString().slice(0, 10)
  })
  const pagamentosInformados = e.solicitacoes.filter((s) => s.situacao === 'Pagamento informado')
  const liberadasSemPgto = e.comissoes.filter((c) => c.status === 'Liberada')
  const parceirosPendentes = e.parceiros.filter((p) => p.status === 'Pendente')

  const fila = [
    { rotulo: 'Candidaturas em análise', qtd: parceirosPendentes.length, cor: 'text-amber-700' },
    {
      rotulo: 'Solicitações aguardando análise',
      qtd: aguardandoAnalise.length,
      cor: 'text-amber-700',
    },
    {
      rotulo: 'Links enviados sem pagamento informado',
      qtd: e.solicitacoes.filter((s) => s.situacao === 'Link de pagamento enviado').length,
      cor: 'text-slate-700',
    },
    { rotulo: 'Links de pagamento vencidos', qtd: linksVencidos.length, cor: 'text-red-700' },
    {
      rotulo: 'Pagamentos informados aguardando conferência',
      qtd: pagamentosInformados.length,
      cor: 'text-orange-700',
    },
    {
      rotulo: 'Comissões liberadas sem pagamento em lote',
      qtd: liberadasSemPgto.length,
      cor: 'text-yellow-700',
    },
  ]

  return (
    <div className="space-y-6">
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            label: 'Total vendido',
            value: sfmFmtBRL(totalVendido),
            caption: 'Só vendas Confirmadas (Recebido ou lançamento manual)',
          },
          {
            label: 'Comissões geradas',
            value: sfmFmtBRL(gerada),
            caption: 'Soma das comissões não canceladas',
          },
          {
            label: 'Liberadas a pagar',
            value: sfmFmtBRL(liberada),
            caption: 'Carência cumprida, sem lote',
          },
          {
            label: 'Retido na carência',
            value: sfmFmtBRL(carencia),
            caption: 'Aguardando data de liberação',
          },
          {
            label: 'Comissões pagas',
            value: sfmFmtBRL(paga),
            caption: 'Já quitadas em lotes com baixa',
          },
          {
            label: 'Solicitações em aberto',
            value: String(solicitacoesAbertas.length),
            caption: 'Nenhuma influi em total vendido antes do Recebido',
          },
        ].map((k) => (
          <Card key={k.label}>
            <CardHeader className="pb-1">
              <CardTitle className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {k.label}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {pronto ? (
                <>
                  <div className="text-2xl font-bold" style={{ color: '#0f2740' }}>
                    {k.value}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">{k.caption}</p>
                </>
              ) : (
                <Skeleton className="h-8 w-28" />
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base" style={{ color: '#0f2740' }}>
            Fila do admin
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Itens que exigem ação da equipe administrativa.
          </p>
        </CardHeader>
        <CardContent className="space-y-2">
          {fila.map((f) => (
            <div
              key={f.rotulo}
              className="flex items-center justify-between rounded-lg border px-3 py-2 text-sm"
            >
              <span>{f.rotulo}</span>
              <span className={'font-semibold ' + f.cor}>{f.qtd}</span>
            </div>
          ))}
          {linksVencidos.length > 0 && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
              {linksVencidos.length === 1
                ? 'Há 1 link de pagamento vencido sem pagamento informado. Reenvie com nova validade ou cancele.'
                : 'Há ' +
                  linksVencidos.length +
                  ' links de pagamento vencidos sem pagamento informado. Reenvie ou cancele.'}
            </div>
          )}
          {solicitacoesAbertas.length === 0 && liberadasSemPgto.length === 0 && (
            <p className="text-sm text-muted-foreground">
              Nada pendente agora. Solicitações novas aparecem aqui.
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base" style={{ color: '#0f2740' }}>
            Últimas solicitações
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {e.solicitacoes.length === 0 && (
            <p className="text-sm text-muted-foreground">
              Nenhuma solicitação de venda enviada pelo parceiro ainda.
            </p>
          )}
          {e.solicitacoes.slice(0, 8).map((s) => (
            <div
              key={s.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm"
            >
              <span className="font-medium">
                {e.ofertas.find((o) => o.id === s.ofertaId)?.nome || 'Oferta removida'}
              </span>
              <span className="text-muted-foreground">
                {sfmFmtData(s.dataPrevista)} · {sfmFmtBRL(s.valorCobradoCents || s.valorCents)}
              </span>
              <SfmBadgeSituacao situacao={s.situacao} />
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base" style={{ color: '#0f2740' }}>
            Comissões por parceiro
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {e.parceiros.filter((p) => e.comissoes.some((c) => c.parceiroId === p.id)).length ===
            0 && <p className="text-sm text-muted-foreground">Sem comissões registradas ainda.</p>}
          {e.parceiros
            .map((p) => ({
              nome: p.nome,
              nivel: p.nivel,
              disponivel: e.comissoes
                .filter((c) => c.parceiroId === p.id && c.status === 'Liberada')
                .reduce((s, c) => s + c.comissaoCents, 0),
              carencia: e.comissoes
                .filter((c) => c.parceiroId === p.id && c.status === 'Em carência')
                .reduce((s, c) => s + c.comissaoCents, 0),
              paga: e.comissoes
                .filter((c) => c.parceiroId === p.id && c.status === 'Paga')
                .reduce((s, c) => s + c.comissaoCents, 0),
            }))
            .filter((g) => g.disponivel + g.carencia + g.paga > 0)
            .map((g) => (
              <div
                key={g.nome}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm"
              >
                <span className="font-medium">
                  {g.nome} <span className="text-muted-foreground">({g.nivel})</span>
                </span>
                <span className="text-muted-foreground">
                  Disponível {sfmFmtBRL(g.disponivel)} · Carência {sfmFmtBRL(g.carencia)} · Pago{' '}
                  {sfmFmtBRL(g.paga)}
                </span>
              </div>
            ))}
        </CardContent>
      </Card>
    </div>
  )
}

// Reexporta para a tela de solicitações usar o mesmo badge de comissão.
export { SfmBadgeStatusComissao }
