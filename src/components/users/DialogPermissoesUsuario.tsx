// Diálogo de permissões granulares por usuário (Flávio).
// Matriz funcionalidade × operação (consultar/incluir/alterar/excluir) + quais
// funis do CRM o usuário pode acessar. Admin não é configurável (acesso total).
import { useEffect, useState } from 'react'
import pb from '@/lib/pocketbase/client'
import { useToast } from '@/hooks/use-toast'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  FUNCIONALIDADES,
  OPERACOES,
  matrizCompleta,
  matrizVazia,
  salvarPermissoes,
  excluirPermissoes,
  type MatrizPermissoes,
  type Operacao,
} from '@/lib/permissoes'
import { listarFunis, type CrmFunil } from '@/services/crmFunis'
import { Loader2, Save, Trash2 } from 'lucide-react'

interface UsuarioAlvo {
  id: string
  email: string
  role?: string
  name?: string
}

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  usuario: UsuarioAlvo | null
  permissoesIniciais: MatrizPermissoes | null
  funisIniciais: string[] | null
  atualizadoPor: string
  onSalvo?: () => void
}

export function DialogPermissoesUsuario({
  open,
  onOpenChange,
  usuario,
  permissoesIniciais,
  funisIniciais,
  atualizadoPor,
  onSalvo,
}: Props) {
  const { toast } = useToast()
  const [matriz, setMatriz] = useState<MatrizPermissoes>(matrizVazia())
  const [funis, setFunis] = useState<CrmFunil[]>([])
  const [funisMarcados, setFunisMarcados] = useState<string[]>([])
  const [restricaoFunis, setRestricaoFunis] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const [removendo, setRemovendo] = useState(false)

  useEffect(() => {
    if (open && usuario) {
      setMatriz(
        permissoesIniciais ? JSON.parse(JSON.stringify(permissoesIniciais)) : matrizCompleta(),
      )
      setFunisMarcados(funisIniciais ? [...funisIniciais] : [])
      setRestricaoFunis(!!funisIniciais)
    }
  }, [open, usuario, permissoesIniciais, funisIniciais])

  useEffect(() => {
    if (!open) return
    let vivo = true
    listarFunis()
      .then((fs) => vivo && setFunis(fs))
      .catch(() => {})
    return () => {
      vivo = false
    }
  }, [open])

  if (!usuario) return null

  const toggle = (func: string, op: Operacao) => {
    setMatriz((m) => ({
      ...m,
      [func]: { ...(m[func] || {}), [op]: !(m[func]?.[op] ?? true) },
    }))
  }

  const marcarTudo = (op: Operacao, valor: boolean) => {
    setMatriz((m) => {
      const novo: MatrizPermissoes = { ...m }
      for (const f of FUNCIONALIDADES) {
        novo[f.key] = { ...(novo[f.key] || {}), [op]: valor }
      }
      return novo
    })
  }

  const salvar = async () => {
    setSalvando(true)
    try {
      await salvarPermissoes(
        usuario.id,
        matriz,
        restricaoFunis ? funisMarcados : null,
        atualizadoPor,
      )
      toast({ title: 'Permissões salvas com sucesso!' })
      onSalvo?.()
      onOpenChange(false)
    } catch (err: any) {
      toast({
        title: 'Erro ao salvar permissões',
        description: err.message,
        variant: 'destructive',
      })
    } finally {
      setSalvando(false)
    }
  }

  const remover = async () => {
    if (!window.confirm('Remover todas as restrições deste usuário? Ele voltará ao acesso padrão.'))
      return
    setRemovendo(true)
    try {
      await excluirPermissoes(usuario.id)
      toast({ title: 'Restrições removidas.' })
      onSalvo?.()
      onOpenChange(false)
    } catch (err: any) {
      toast({
        title: 'Erro ao remover',
        description: err.message,
        variant: 'destructive',
      })
    } finally {
      setRemovendo(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>
            Permissões granulares — {usuario.name || usuario.email.split('@')[0]}
          </DialogTitle>
          <DialogDescription>
            Marque o que o usuário pode fazer em cada funcionalidade. Operação desmarcada =
            bloqueada.
            {usuario.role === 'admin' && ' Administradores sempre têm acesso total.'}
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="flex-1 min-h-0 pr-3 -mr-3">
          <div className="border rounded-lg overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-muted/50 border-b">
                  <th className="text-left font-medium p-3">Funcionalidade</th>
                  {OPERACOES.map((op) => (
                    <th key={op.key} className="text-center font-medium p-3 w-28">
                      {op.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {FUNCIONALIDADES.map((f) => (
                  <tr key={f.key} className="border-b last:border-b-0 hover:bg-muted/30">
                    <td className="p-3 font-medium">{f.label}</td>
                    {OPERACOES.map((op) => (
                      <td key={op.key} className="text-center p-3">
                        <Checkbox
                          aria-label={`${op.label} em ${f.label}`}
                          checked={matriz[f.key]?.[op] ?? true}
                          onCheckedChange={() => toggle(f.key, op.key)}
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {OPERACOES.map((op) => (
              <Button
                key={op.key}
                variant="outline"
                size="sm"
                onClick={() => marcarTudo(op.key, true)}
              >
                Marcar todo(a)s {op.label.toLowerCase()}
              </Button>
            ))}
          </div>

          <div className="mt-6 p-4 border rounded-lg space-y-3">
            <div className="flex items-center gap-2 flex-wrap">
              <Checkbox
                id="restringir-funis"
                checked={restricaoFunis}
                onCheckedChange={(v) => setRestricaoFunis(!!v)}
              />
              <Label htmlFor="restringir-funis" className="font-medium cursor-pointer">
                Restringir funis do CRM que este usuário pode acessar
              </Label>
              {restricaoFunis && (
                <Badge variant="secondary" className="text-[11px]">
                  {funisMarcados.length} de {funis.length} funis
                </Badge>
              )}
            </div>
            {restricaoFunis && (
              <>
                <p className="text-xs text-muted-foreground">
                  Desmarque os funis que o usuário NÃO pode ver. No seletor do Kanban do CRM ele
                  verá apenas os funis autorizados.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {funis.map((f) => (
                    <div key={f.id} className="flex items-center gap-2 p-2 border rounded-md">
                      <Checkbox
                        id={`funil-${f.id}`}
                        checked={funisMarcados.includes(f.id)}
                        onCheckedChange={(v) =>
                          setFunisMarcados((prev) =>
                            v ? [...prev, f.id] : prev.filter((id) => id !== f.id),
                          )
                        }
                      />
                      <Label htmlFor={`funil-${f.id}`} className="cursor-pointer text-sm flex-1">
                        {f.nome}
                      </Label>
                      <Badge variant="outline" className="text-[10px] uppercase">
                        {f.tipo}
                      </Badge>
                    </div>
                  ))}
                  {funis.length === 0 && (
                    <p className="text-xs text-muted-foreground">Nenhum funil cadastrado.</p>
                  )}
                </div>
              </>
            )}
          </div>
        </ScrollArea>

        <DialogFooter className="gap-2 pt-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button
            variant="ghost"
            onClick={remover}
            disabled={removendo}
            className="text-destructive hover:bg-destructive/10"
          >
            {removendo ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <Trash2 className="w-4 h-4 mr-2" />
            )}
            Remover restrições
          </Button>
          <Button onClick={salvar} disabled={salvando}>
            {salvando ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <Save className="w-4 h-4 mr-2" />
            )}
            Salvar permissões
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
