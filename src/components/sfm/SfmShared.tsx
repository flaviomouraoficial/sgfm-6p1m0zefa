// SFM | Componentes visuais compartilhados entre admin e área do parceiro.
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { toast } from '@/hooks/use-toast'
import { useState } from 'react'
import {
  SFM_CORES,
  SFM_ORDEM_ESTADOS,
  type SfmSituacao,
  type SfmSolicitacao,
  type SfmStatusComissao,
  type SfmStatusParceiro,
  type SfmStatusVenda,
} from '@/lib/sfm'

export function SfmBadgeStatusParceiro({ status }: { status: SfmStatusParceiro }) {
  const map: Record<string, string> = {
    Ativo: 'bg-green-100 text-green-800 border-green-200',
    Pendente: 'bg-amber-100 text-amber-800 border-amber-200',
    Suspenso: 'bg-amber-100 text-amber-800 border-amber-200',
    Desligado: 'bg-red-100 text-red-800 border-red-200',
  }
  return (
    <Badge variant="outline" className={map[status] || ''}>
      {status}
    </Badge>
  )
}

export function SfmBadgeStatusVenda({ status }: { status: SfmStatusVenda }) {
  const map: Record<string, string> = {
    Confirmada: 'bg-green-100 text-green-800 border-green-200',
    Cancelada: 'bg-red-100 text-red-800 border-red-200',
    Reembolsada: 'bg-red-100 text-red-800 border-red-200',
  }
  return (
    <Badge variant="outline" className={map[status] || ''}>
      {status}
    </Badge>
  )
}

export function SfmBadgeStatusComissao({ status }: { status: SfmStatusComissao }) {
  const map: Record<string, string> = {
    'Em carência': 'bg-amber-100 text-amber-800 border-amber-200',
    Liberada: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    Paga: 'bg-green-100 text-green-800 border-green-200',
    Cancelada: 'bg-red-100 text-red-800 border-red-200',
  }
  return (
    <Badge variant="outline" className={map[status] || ''}>
      {status}
    </Badge>
  )
}

export function SfmBadgeSituacao({ situacao }: { situacao: SfmSituacao }) {
  const map: Record<string, string> = {
    Enviada: 'bg-slate-100 text-slate-800 border-slate-200',
    'Em análise': 'bg-amber-100 text-amber-800 border-amber-200',
    'Link de pagamento enviado': 'bg-blue-100 text-blue-800 border-blue-200',
    'Pagamento informado': 'bg-orange-100 text-orange-800 border-orange-200',
    Recebido: 'bg-green-100 text-green-800 border-green-200',
    Recusada: 'bg-red-100 text-red-800 border-red-200',
    Cancelada: 'bg-red-100 text-red-800 border-red-200',
  }
  return (
    <Badge variant="outline" className={map[situacao] || ''}>
      {situacao}
    </Badge>
  )
}

// Linha de tempo dos sete estados: alcançados preenchidos, futuros apagados.
export function SfmTimeline({ s }: { s: SfmSolicitacao }) {
  const idx = SFM_ORDEM_ESTADOS.indexOf(s.situacao)
  const finalIdx = ['Recusada', 'Cancelada'].includes(s.situacao)
    ? SFM_ORDEM_ESTADOS.length - 1
    : idx
  return (
    <ol className="flex flex-wrap gap-1 text-xs">
      {SFM_ORDEM_ESTADOS.map((est, i) => {
        const tl = s.timeline?.[est]
        const atingeFinal = s.situacao === 'Recusada' || s.situacao === 'Cancelada'
        const alcançado = atingeFinal ? i <= finalIdx && !!tl : i <= idx
        return (
          <li
            key={est}
            className={
              'rounded-full px-2 py-0.5 border ' +
              (alcançado ? 'border-transparent text-white' : 'border-muted text-muted-foreground')
            }
            style={alcançado ? { background: SFM_CORES.navy } : undefined}
          >
            {est}
            {alcançado && tl ? ' · ' + tl.data : ''}
          </li>
        )
      })}
    </ol>
  )
}

// Diálogo genérico de motivo obrigatório (recusa, cancelamento, ajuste...).
export function SfmDialogMotivo({
  aberto,
  titulo,
  texto,
  onCancelar,
  onConfirmar,
}: {
  aberto: boolean
  titulo: string
  texto: string
  onCancelar: () => void
  onConfirmar: (motivo: string) => void
}) {
  const [motivo, setMotivo] = useState('')
  return (
    <Dialog
      open={aberto}
      onOpenChange={(o) => {
        if (!o) {
          setMotivo('')
          onCancelar()
        }
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{titulo}</DialogTitle>
          <DialogDescription>{texto}</DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          <Label htmlFor="sfm-motivo">Motivo</Label>
          <Textarea
            id="sfm-motivo"
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
            placeholder="Descreva o motivo para o histórico"
          />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onCancelar}>
            Cancelar
          </Button>
          <Button
            onClick={() => {
              if (!motivo.trim()) {
                toast({
                  title: 'Informe o motivo para registrar no histórico.',
                  variant: 'destructive',
                })
                return
              }
              onConfirmar(motivo.trim())
              setMotivo('')
            }}
          >
            Confirmar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
