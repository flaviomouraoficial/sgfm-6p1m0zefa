// SFM | Ficha espelhada da oferta: leitura (parceiro) e edição (admin).
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { toast } from '@/hooks/use-toast'
import { sfmFichaPadrao, sfmResumoOferta, type SfmOferta, type SfmOfertaFicha } from '@/lib/sfm'

const CAMPOS_TEXTO: { key: keyof SfmOfertaFicha; label: string }[] = [
  { key: 'nomeComercial', label: 'Nome comercial (igual na página de vendas)' },
  { key: 'paginaUrl', label: 'Endereço da página de vendas' },
  { key: 'promessa', label: 'Promessa central em uma frase' },
  { key: 'paraQuem', label: 'Para quem é' },
  { key: 'paraQuemNao', label: 'Para quem não é' },
  { key: 'formatoEntrega', label: 'Formato de entrega' },
  { key: 'cargaHoraria', label: 'Carga horária' },
  { key: 'numeroEncontros', label: 'Número de encontros' },
  { key: 'periodicidade', label: 'Periodicidade' },
  { key: 'preRequisitos', label: 'Pré-requisitos' },
  { key: 'investimentoTabela', label: 'Investimento de tabela' },
  { key: 'formasPagamento', label: 'Formas de pagamento aceitas' },
  { key: 'maxParcelas', label: 'Número máximo de parcelas' },
  { key: 'descontoAvista', label: 'Desconto à vista (quando houver)' },
  { key: 'garantiaDias', label: 'Garantia em dias' },
  { key: 'regrasReembolso', label: 'Regras de reembolso' },
  {
    key: 'posicaoEscada',
    label: 'Posição na escada de valor (entrada, principal, upsell, downsell)',
  },
]

const CAMPOS_LISTA: { key: 'incluido' | 'naoIncluido'; label: string }[] = [
  { key: 'incluido', label: 'O que está incluído (um item por linha)' },
  { key: 'naoIncluido', label: 'O que não está incluído (um item por linha)' },
]

function FichaCampos({ f }: { f: SfmOfertaFicha }) {
  return (
    <div className="space-y-3 text-sm">
      <div>
        <p className="font-semibold" style={{ color: '#0f2740' }}>
          {f.nomeComercial || 'Sem nome comercial'}
        </p>
        {f.paginaUrl && (
          <a
            className="text-xs underline break-all"
            href={f.paginaUrl}
            target="_blank"
            rel="noreferrer"
          >
            {f.paginaUrl}
          </a>
        )}
      </div>
      {f.promessa && <p>{f.promessa}</p>}
      <div className="grid gap-3 sm:grid-cols-2">
        {f.paraQuem && (
          <div>
            <p className="text-xs font-semibold uppercase text-muted-foreground">Para quem é</p>
            <p>{f.paraQuem}</p>
          </div>
        )}
        {f.paraQuemNao && (
          <div>
            <p className="text-xs font-semibold uppercase text-muted-foreground">Para quem não é</p>
            <p>{f.paraQuemNao}</p>
          </div>
        )}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <p className="text-xs font-semibold uppercase text-muted-foreground">
            O que está incluído
          </p>
          <ul className="list-disc pl-4">
            {(f.incluido || []).map((i, k) => (
              <li key={k}>{i}</li>
            ))}
          </ul>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase text-muted-foreground">
            O que não está incluído
          </p>
          <ul className="list-disc pl-4">
            {(f.naoIncluido || []).map((i, k) => (
              <li key={k}>{i}</li>
            ))}
          </ul>
        </div>
      </div>
      <div className="grid gap-x-4 gap-y-1 sm:grid-cols-2">
        {[
          [
            'Formato e duração',
            [f.formatoEntrega, f.cargaHoraria, f.numeroEncontros, f.periodicidade]
              .filter(Boolean)
              .join(' · '),
          ],
          ['Pré-requisitos', f.preRequisitos],
          ['Investimento de tabela', f.investimentoTabela],
          ['Formas de pagamento', f.formasPagamento],
          ['Máximo de parcelas', f.maxParcelas],
          ['Desconto à vista', f.descontoAvista],
          ['Garantia', f.garantiaDias],
          ['Regras de reembolso', f.regrasReembolso],
          ['Posição na escada de valor', f.posicaoEscada],
        ]
          .filter(([, v]) => v)
          .map(([k, v]) => (
            <div
              key={k as string}
              className="flex justify-between gap-3 border-b border-dashed py-1"
            >
              <span className="text-muted-foreground">{k}</span>
              <span className="text-right">{v}</span>
            </div>
          ))}
      </div>
      {f.falaOficial && (
        <div
          className="rounded-lg border px-3 py-2"
          style={{ borderColor: '#b08d4f55', background: '#f7f0e1' }}
        >
          <p className="text-xs font-semibold uppercase" style={{ color: '#6b5427' }}>
            Fala oficial do parceiro
          </p>
          <p>{f.falaOficial}</p>
        </div>
      )}
      {f.pontosAtencao && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-red-800">
          <p className="text-xs font-semibold uppercase">Pontos de atenção</p>
          <p>{f.pontosAtencao}</p>
        </div>
      )}
      <p className="text-xs text-muted-foreground">
        O parceiro precisa reproduzir as condições exatamente como descritas na página de vendas,
        sem criar condição própria.
      </p>
    </div>
  )
}

export function SfmFichaLeitura({
  oferta,
  aberto,
  onFechar,
  mostrarResumo,
}: {
  oferta: SfmOferta
  aberto: boolean
  onFechar: () => void
  mostrarResumo?: boolean
}) {
  return (
    <Dialog open={aberto} onOpenChange={(o) => !o && onFechar()}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Ficha da oferta</DialogTitle>
        </DialogHeader>
        <FichaCampos f={oferta.ficha || sfmFichaPadrao()} />
        {mostrarResumo && (
          <Button
            variant="outline"
            onClick={() => {
              navigator.clipboard
                .writeText(sfmResumoOferta(oferta))
                .then(() => toast({ title: 'Resumo da oferta copiado.' }))
                .catch(() => toast({ title: 'Não foi possível copiar.', variant: 'destructive' }))
            }}
          >
            Copiar resumo da oferta
          </Button>
        )}
      </DialogContent>
    </Dialog>
  )
}

export function SfmFichaEdicao({
  ficha,
  onChange,
}: {
  ficha: SfmOfertaFicha
  onChange: (f: SfmOfertaFicha) => void
}) {
  const set = (k: keyof SfmOfertaFicha, v: string | string[]) =>
    onChange({ ...ficha, [k]: v } as SfmOfertaFicha)
  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        {CAMPOS_TEXTO.map((c) => (
          <div key={c.key} className="space-y-1">
            <Label htmlFor={'sfm-ficha-' + c.key}>{c.label}</Label>
            <Input
              id={'sfm-ficha-' + c.key}
              value={(ficha[c.key] as string) || ''}
              onChange={(e) => set(c.key, e.target.value)}
            />
          </div>
        ))}
      </div>
      {CAMPOS_LISTA.map((c) => (
        <div key={c.key} className="space-y-1">
          <Label htmlFor={'sfm-ficha-' + c.key}>{c.label}</Label>
          <Textarea
            id={'sfm-ficha-' + c.key}
            rows={3}
            value={(ficha[c.key] as string[])?.join('\n') || ''}
            onChange={(e) =>
              set(
                c.key,
                e.target.value.split('\n').filter((x) => x.trim()),
              )
            }
          />
        </div>
      ))}
      <div className="space-y-1">
        <Label htmlFor="sfm-ficha-fala">Fala oficial do parceiro</Label>
        <Textarea
          id="sfm-ficha-fala"
          rows={2}
          value={ficha.falaOficial || ''}
          onChange={(e) => set('falaOficial', e.target.value)}
        />
      </div>
      <div className="space-y-1">
        <Label htmlFor="sfm-ficha-atencao">Pontos de atenção (o que ele não pode dizer)</Label>
        <Textarea
          id="sfm-ficha-atencao"
          rows={2}
          value={ficha.pontosAtencao || ''}
          onChange={(e) => set('pontosAtencao', e.target.value)}
        />
      </div>
    </div>
  )
}
