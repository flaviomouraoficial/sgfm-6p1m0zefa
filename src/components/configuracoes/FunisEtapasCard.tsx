import { useEffect, useState } from 'react'
import pb from '@/lib/pocketbase/client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { toast } from '@/hooks/use-toast'
import { Plus, Trash2, GripVertical, RefreshCw } from 'lucide-react'
import {
  listarFunis,
  listarMotivosPerda,
  salvarEtapasFunil,
  alternarMotivoPerda,
} from '@/services/crmFunis'
import type { CrmFunil, CrmMotivoPerda, CrmEtapa } from '@/services/crmFunis'

// Card de Configurações: edita as etapas de cada funil e ativa/desativa
// motivos de perda do catálogo.

export function FunisEtapasCard() {
  const [funis, setFunis] = useState<CrmFunil[]>([])
  const [motivos, setMotivos] = useState<CrmMotivoPerda[]>([])
  const [funilId, setFunilId] = useState('')
  const [novaEtapa, setNovaEtapa] = useState('')
  const [carregando, setCarregando] = useState(true)
  const [salvando, setSalvando] = useState(false)

  const recarregar = async () => {
    try {
      setCarregando(true)
      const [fs, ms] = await Promise.all([listarFunis(), listarMotivosPerda()])
      setFunis(fs)
      setMotivos(ms)
      setFunilId((atual) => atual || fs[0]?.id || '')
    } catch (err) {
      toast({
        title: 'Erro',
        description: 'Falha ao carregar funis e motivos.',
        variant: 'destructive',
      })
    } finally {
      setCarregando(false)
    }
  }

  useEffect(() => {
    recarregar()
  }, [])

  const funil = funis.find((f) => f.id === funilId) || null
  const etapas: CrmEtapa[] = funil ? funil.etapas : []

  const adicionarEtapa = () => {
    const nome = novaEtapa.trim()
    if (!nome || !funil) return
    const nova: CrmEtapa = {
      id: 'etapa_' + Math.random().toString(36).slice(2, 10),
      label: nome,
    }
    const novasEtapas = [...etapas, nova]
    setFunis((fs) => fs.map((f) => (f.id === funil.id ? { ...f, etapas: novasEtapas } : f)))
    setNovaEtapa('')
  }

  const removerEtapa = (id: string) => {
    if (!funil) return
    const novasEtapas = etapas.filter((e) => e.id !== id)
    setFunis((fs) => fs.map((f) => (f.id === funil.id ? { ...f, etapas: novasEtapas } : f)))
  }

  const renomearEtapa = (id: string, label: string) => {
    if (!funil) return
    const novasEtapas = etapas.map((e) => (e.id === id ? { ...e, label } : e))
    setFunis((fs) => fs.map((f) => (f.id === funil.id ? { ...f, etapas: novasEtapas } : f)))
  }

  const persistirEtapas = async () => {
    if (!funil) return
    try {
      setSalvando(true)
      await salvarEtapasFunil(funil.id, funil.etapas)
      toast({ title: 'Sucesso', description: 'Etapas salvas.' })
    } catch (err) {
      toast({
        title: 'Erro',
        description: 'Falha ao salvar etapas.',
        variant: 'destructive',
      })
    } finally {
      setSalvando(false)
    }
  }

  const toggleMotivo = async (motivo: CrmMotivoPerda) => {
    try {
      const atualizado = await alternarMotivoPerda(motivo.id, !motivo.ativo)
      setMotivos((ms) => ms.map((m) => (m.id === motivo.id ? atualizado : m)))
    } catch (err) {
      toast({
        title: 'Erro',
        description: 'Falha ao atualizar o motivo.',
        variant: 'destructive',
      })
    }
  }

  return (
    <Card className="shadow-sm mt-6">
      <CardHeader>
        <CardTitle>Funis e Etapas do CRM</CardTitle>
        <CardDescription>
          Personalize as etapas de cada funil (B2B, B2C, Pós-venda) e o catálogo de motivos de perda
          usado no fechamento de negócios.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {carregando ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <RefreshCw className="h-4 w-4 animate-spin" aria-hidden="true" /> Carregando...
          </div>
        ) : (
          <>
            <div className="space-y-2">
              <Label htmlFor="funil-selecao">Funil</Label>
              <select
                id="funil-selecao"
                value={funilId}
                onChange={(e) => setFunilId(e.target.value)}
                className="h-10 rounded-md border border-input bg-background px-3 py-2 text-sm w-full sm:w-auto"
              >
                {funis.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.nome}
                  </option>
                ))}
              </select>
            </div>

            {funil && (
              <div className="space-y-3">
                <Label className="text-sm font-semibold">Etapas do funil {funil.nome}</Label>
                <ul className="space-y-2">
                  {etapas.map((etapa, idx) => (
                    <li
                      key={etapa.id}
                      className="flex items-center gap-2 rounded-md border border-border/60 bg-muted/20 px-3 py-2"
                    >
                      <GripVertical
                        className="h-4 w-4 text-muted-foreground shrink-0"
                        aria-hidden="true"
                      />
                      <span className="text-xs text-muted-foreground w-5">{idx + 1}.</span>
                      <Input
                        value={etapa.label}
                        onChange={(e) => renomearEtapa(etapa.id, e.target.value)}
                        aria-label={`Nome da etapa ${idx + 1}`}
                        className="h-8 flex-1"
                      />
                      <button
                        type="button"
                        aria-label={`Remover etapa ${etapa.label}`}
                        onClick={() => removerEtapa(etapa.id)}
                        className="text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </li>
                  ))}
                  {etapas.length === 0 && (
                    <li className="text-sm text-muted-foreground">Nenhuma etapa configurada.</li>
                  )}
                </ul>

                <div className="flex gap-2 items-end">
                  <div className="flex-1 space-y-1">
                    <Label htmlFor="nova-etapa">Nova etapa</Label>
                    <Input
                      id="nova-etapa"
                      value={novaEtapa}
                      onChange={(e) => setNovaEtapa(e.target.value)}
                      placeholder="Ex: Diagnóstico"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault()
                          adicionarEtapa()
                        }
                      }}
                    />
                  </div>
                  <Button type="button" onClick={adicionarEtapa} aria-label="Adicionar etapa">
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>

                <Button onClick={persistirEtapas} disabled={salvando || !funil} className="mt-2">
                  {salvando && <RefreshCw className="h-4 w-4 mr-2 animate-spin" />}
                  Salvar etapas de {funil.nome}
                </Button>
              </div>
            )}

            <div className="space-y-3 border-t pt-4">
              <Label className="text-sm font-semibold">Motivos de perda</Label>
              <p className="text-xs text-muted-foreground">
                Motivos inativos não aparecem no fechamento de negócio como perdido.
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                {motivos.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between gap-2 rounded-md border border-border/60 bg-muted/20 px-3 py-2"
                  >
                    <Badge variant={m.ativo ? 'default' : 'outline'}>{m.nome}</Badge>
                    <Switch
                      checked={m.ativo}
                      onCheckedChange={() => toggleMotivo(m)}
                      aria-label={`${m.ativo ? 'Desativar' : 'Ativar'} motivo ${m.nome}`}
                    />
                  </div>
                ))}
                {motivos.length === 0 && (
                  <p className="text-sm text-muted-foreground">Nenhum motivo cadastrado.</p>
                )}
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}
