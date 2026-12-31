// SFM | Admin: Parceiros, com níveis (Afiliado, Parceiro, Parceiro de
// Negócios), aprovação, suspensão, promoção e rebaixamento com justificativa.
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
import { SfmBadgeStatusParceiro, SfmDialogMotivo } from '@/components/sfm/SfmShared'
import {
  SFM_NIVEL,
  SFM_STATUS_PARCEIRO,
  sfmFmtBRL,
  sfmFmtData,
  sfmHoje,
  type SfmNivel,
  type SfmParceiro,
} from '@/lib/sfm'
import { sfmPromover, sfmRebaixar } from '@/lib/sfm-estado'

export function SfmParceiros({
  parceiros,
  comissoes,
  vendas,
  onSave,
  onExcluir,
}: {
  parceiros: SfmParceiro[]
  comissoes: { parceiroId: string; comissaoCents: number; status: string }[]
  vendas: { parceiroId: string | null; valorCents: number; status: string }[]
  onSave: (p: SfmParceiro) => void
  onExcluir: (id: string) => void
}) {
  const [editando, setEditando] = useState<SfmParceiro | null>(null)
  const [acaoNivel, setAcaoNivel] = useState<{
    p: SfmParceiro
    novo: SfmNivel
    tipo: string
  } | null>(null)
  const [acaoStatus, setAcaoStatus] = useState<{
    p: SfmParceiro
    novo: SfmParceiro['status']
    acao: string
  } | null>(null)

  function novoParceiro() {
    setEditando({
      id: '',
      nome: '',
      email: '',
      telefone: '',
      tipoPessoa: 'Física',
      doc: '',
      nivel: 'Afiliado',
      status: 'Pendente',
      entrada: sfmHoje(),
      codigo: '',
      pix: '',
      banco: '',
      obs: '',
      historico: [],
    })
  }

  function salvar() {
    if (!editando) return
    if (!editando.nome.trim()) {
      toast({ title: 'Informe o nome do parceiro.', variant: 'destructive' })
      return
    }
    onSave(editando)
    setEditando(null)
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={novoParceiro}>Novo parceiro</Button>
      </div>

      {parceiros.length === 0 && (
        <Card>
          <CardContent className="py-8 text-center text-sm text-muted-foreground">
            Nenhum parceiro cadastrado. Clique em Novo parceiro para iniciar.
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        {parceiros.map((p) => {
          const totalVendido = vendas
            .filter((v) => v.parceiroId === p.id && v.status === 'Confirmada')
            .reduce((s, v) => s + v.valorCents, 0)
          const comissaoAberta = comissoes
            .filter(
              (c) =>
                c.parceiroId === p.id && (c.status === 'Em carência' || c.status === 'Liberada'),
            )
            .reduce((s, c) => s + c.comissaoCents, 0)
          return (
            <Card key={p.id}>
              <CardHeader className="pb-2">
                <CardTitle className="text-base" style={{ color: '#0f2740' }}>
                  {p.nome}
                </CardTitle>
                <p className="text-xs text-muted-foreground">
                  Código {p.codigo} · {p.nivel} · entrada em {sfmFmtData(p.entrada)}
                </p>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <div className="flex items-center gap-2">
                  <SfmBadgeStatusParceiro status={p.status} />
                  <span className="text-xs text-muted-foreground">{p.email}</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  Vendido {sfmFmtBRL(totalVendido)} · Comissão em aberto {sfmFmtBRL(comissaoAberta)}
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  {p.status === 'Pendente' && (
                    <Button
                      size="sm"
                      onClick={() =>
                        onSave({
                          ...p,
                          status: 'Ativo',
                          historico: [
                            {
                              data: new Date().toLocaleString('pt-BR'),
                              acao: 'Aprovação',
                              motivo: 'Cadastro aprovado pela gestão',
                              autor: 'Gestão',
                            },
                            ...(p.historico || []),
                          ],
                        })
                      }
                    >
                      Aprovar
                    </Button>
                  )}
                  {p.status === 'Ativo' && (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setAcaoStatus({ p, novo: 'Suspenso', acao: 'Suspensão' })}
                    >
                      Suspender
                    </Button>
                  )}
                  {p.status === 'Suspenso' && (
                    <Button
                      size="sm"
                      onClick={() => setAcaoStatus({ p, novo: 'Ativo', acao: 'Reativação' })}
                    >
                      Reativar
                    </Button>
                  )}
                  {p.status !== 'Desligado' && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setAcaoStatus({ p, novo: 'Desligado', acao: 'Desligamento' })}
                    >
                      Desligar
                    </Button>
                  )}
                  {sfmPromover(p.nivel) && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setAcaoNivel({
                          p,
                          novo: sfmPromover(p.nivel) as SfmNivel,
                          tipo: 'Promoção',
                        })
                      }
                    >
                      Promover para {sfmPromover(p.nivel)}
                    </Button>
                  )}
                  {sfmRebaixar(p.nivel) && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setAcaoNivel({
                          p,
                          novo: sfmRebaixar(p.nivel) as SfmNivel,
                          tipo: 'Rebaixamento',
                        })
                      }
                    >
                      Rebaixar para {sfmRebaixar(p.nivel)}
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setEditando(JSON.parse(JSON.stringify(p)))}
                  >
                    Editar
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => {
                      const usado = vendas.some((v) => v.parceiroId === p.id)
                      if (usado) {
                        toast({
                          title: 'Este parceiro possui vendas. Desligue-o em vez de excluir.',
                          variant: 'destructive',
                        })
                        return
                      }
                      if (window.confirm('Excluir o cadastro de ' + p.nome + '?')) onExcluir(p.id)
                    }}
                  >
                    Excluir
                  </Button>
                </div>
                {(p.historico || []).length > 0 && (
                  <details className="text-xs text-muted-foreground">
                    <summary className="cursor-pointer font-medium">
                      Histórico ({p.historico.length})
                    </summary>
                    <div className="mt-1 space-y-1">
                      {p.historico.slice(0, 10).map((h, i) => (
                        <p key={i} className="border-l-2 pl-2" style={{ borderColor: '#b08d4f' }}>
                          <strong>{h.acao}</strong> em {h.data}
                          {h.autor ? ' por ' + h.autor : ''}
                          {h.motivo ? ': ' + h.motivo : ''}
                        </p>
                      ))}
                    </div>
                  </details>
                )}
              </CardContent>
            </Card>
          )
        })}
      </div>

      <Dialog open={!!editando} onOpenChange={(o) => !o && setEditando(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{editando?.id ? 'Editar parceiro' : 'Novo parceiro'}</DialogTitle>
          </DialogHeader>
          {editando && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1 sm:col-span-2">
                <Label htmlFor="sfm-pa-nome">Nome completo</Label>
                <Input
                  id="sfm-pa-nome"
                  value={editando.nome}
                  onChange={(e) => setEditando({ ...editando, nome: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="sfm-pa-email">E-mail</Label>
                <Input
                  id="sfm-pa-email"
                  type="email"
                  value={editando.email}
                  onChange={(e) => setEditando({ ...editando, email: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="sfm-pa-tel">Telefone ou WhatsApp</Label>
                <Input
                  id="sfm-pa-tel"
                  type="tel"
                  value={editando.telefone}
                  onChange={(e) => setEditando({ ...editando, telefone: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="sfm-pa-doc">CPF ou CNPJ</Label>
                <Input
                  id="sfm-pa-doc"
                  inputMode="numeric"
                  value={editando.doc}
                  onChange={(e) => setEditando({ ...editando, doc: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label>Nível</Label>
                <Select
                  value={editando.nivel}
                  onValueChange={(v) => setEditando({ ...editando, nivel: v as SfmNivel })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SFM_NIVEL.map((n) => (
                      <SelectItem key={n} value={n}>
                        {n}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="sfm-pa-codigo">Código de indicação (6 caracteres)</Label>
                <Input
                  id="sfm-pa-codigo"
                  maxLength={6}
                  value={editando.codigo}
                  onChange={(e) =>
                    setEditando({ ...editando, codigo: e.target.value.toUpperCase() })
                  }
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="sfm-pa-pix">Chave Pix</Label>
                <Input
                  id="sfm-pa-pix"
                  value={editando.pix}
                  onChange={(e) => setEditando({ ...editando, pix: e.target.value })}
                />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <Label htmlFor="sfm-pa-obs">Observações</Label>
                <Input
                  id="sfm-pa-obs"
                  value={editando.obs}
                  onChange={(e) => setEditando({ ...editando, obs: e.target.value })}
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditando(null)}>
              Cancelar
            </Button>
            <Button onClick={salvar}>Salvar parceiro</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <SfmDialogMotivo
        aberto={!!acaoNivel}
        titulo={acaoNivel ? acaoNivel.tipo + ' de nível' : ''}
        texto={
          acaoNivel
            ? 'Mudar ' +
              acaoNivel.p.nome +
              ' de ' +
              acaoNivel.p.nivel +
              ' para ' +
              acaoNivel.novo +
              '. Informe a justificativa para o histórico.'
            : ''
        }
        onCancelar={() => setAcaoNivel(null)}
        onConfirmar={(motivo) => {
          if (!acaoNivel) return
          const p = acaoNivel.p
          onSave({
            ...p,
            nivel: acaoNivel.novo,
            historico: [
              {
                data: new Date().toLocaleString('pt-BR'),
                acao: acaoNivel.tipo + ': ' + acaoNivel.p.nivel + ' para ' + acaoNivel.novo,
                motivo,
                autor: 'Gestão',
              },
              ...(p.historico || []),
            ],
          })
          toast({ title: acaoNivel.tipo + ' registrada no histórico.' })
          setAcaoNivel(null)
        }}
      />

      <SfmDialogMotivo
        aberto={!!acaoStatus}
        titulo={acaoStatus ? acaoStatus.acao : ''}
        texto={
          acaoStatus
            ? 'Informe o motivo para ' +
              acaoStatus.acao.toLowerCase() +
              ' ' +
              acaoStatus.p.nome +
              '.'
            : ''
        }
        onCancelar={() => setAcaoStatus(null)}
        onConfirmar={(motivo) => {
          if (!acaoStatus) return
          const p = acaoStatus.p
          onSave({
            ...p,
            status: acaoStatus.novo,
            historico: [
              {
                data: new Date().toLocaleString('pt-BR'),
                acao: acaoStatus.acao,
                motivo,
                autor: 'Gestão',
              },
              ...(p.historico || []),
            ],
          })
          toast({ title: acaoStatus.acao + ' registrada.' })
          setAcaoStatus(null)
        }}
      />
    </div>
  )
}
