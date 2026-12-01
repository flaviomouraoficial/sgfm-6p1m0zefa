import { useState } from 'react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { useToast } from '@/hooks/use-toast'
import { pesquisaService } from '@/services/pesquisaSatisfacao'
import type { RegistroResposta } from '@/lib/pesquisa-satisfacao'
import { Loader2, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'

const ROTULO_SEM_DADO = '—'

function rotuloData(registro: RegistroResposta): string {
  const iso = registro.criado_em || registro.created
  if (!iso) return ROTULO_SEM_DADO
  const d = new Date(iso)
  return isNaN(d.getTime()) ? ROTULO_SEM_DADO : d.toLocaleDateString('pt-BR')
}

interface Props {
  /** Registro exibido nesta linha — a confirmação e a exclusão são por registro. */
  registro: RegistroResposta
  /** Revalida a lista e os agregados do painel após a exclusão. */
  aoExcluir: (id: string) => void
}

export function ExcluirAvaliacaoButton({ registro, aoExcluir }: Props) {
  const { toast } = useToast()
  const [aberto, setAberto] = useState(false)
  const [excluindo, setExcluindo] = useState(false)

  const quem = [registro.nome_respondente, registro.empresa].filter(Boolean).join(' · ')

  const confirmar = async () => {
    setExcluindo(true)
    try {
      await pesquisaService.excluirResposta(registro.id)
      toast({
        title: 'Avaliação excluída',
        description: 'O registro foi apagado permanentemente.',
      })
      setAberto(false)
      aoExcluir(registro.id)
    } catch (e) {
      console.error('Falha ao excluir avaliação', e)
      const mensagem =
        (e as { response?: { message?: string } })?.response?.message ||
        'Não foi possível excluir a avaliação. Verifique sua permissão e tente novamente — o registro continua na lista.'
      toast({
        variant: 'destructive',
        title: 'Erro ao excluir',
        description: mensagem,
      })
      // O registro permanece na tela: só fechamos o diálogo em caso de sucesso.
      setAberto(false)
    } finally {
      setExcluindo(false)
    }
  }

  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        className="h-8 w-8 p-0 text-destructive hover:text-destructive"
        aria-label={`Excluir avaliação de ${quem || 'respondente sem nome'}`}
        title="Excluir avaliação"
        onClick={() => setAberto(true)}
      >
        <Trash2 className="h-4 w-4" aria-hidden="true" />
      </Button>

      <AlertDialog open={aberto} onOpenChange={setAberto}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir esta avaliação?</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2">
                <p>
                  A avaliação{quem ? ` de ${quem}` : ''}, respondida em {rotuloData(registro)}, será
                  apagada permanentemente.
                </p>
                <p className="font-medium text-destructive">
                  Esta ação é permanente e não pode ser desfeita. As médias, gráficos e listas do
                  painel serão recalculados sem este registro.
                </p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={excluindo}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault() // mantém o diálogo aberto até a exclusão terminar
                confirmar()
              }}
              disabled={excluindo}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {excluindo ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                  Excluindo…
                </>
              ) : (
                'Sim, excluir'
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

export default ExcluirAvaliacaoButton
