// Guard de rota: exige "consultar" na funcionalidade. Admin passa sempre;
// usuário sem registro de permissões não é afetado. Usuário restrito sem
// permissão é redirecionado para /admin com aviso.
import { useEffect, useRef } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '@/hooks/use-auth'
import { useToast } from '@/hooks/use-toast'
import { usePermissoesProntas } from '@/hooks/use-permissoes'
import { podeConsultar } from '@/lib/permissoes'

export function RotaProtegida({
  funcionalidade,
  children,
}: {
  funcionalidade: string
  children: React.ReactNode
}) {
  const { user } = useAuth()
  const prontas = usePermissoesProntas()
  const { toast } = useToast()
  const avisou = useRef(false)

  const permitido = !user || podeConsultar(user, funcionalidade)

  useEffect(() => {
    if (prontas && !permitido && !avisou.current) {
      avisou.current = true
      toast({
        title: 'Acesso restrito',
        description: 'Você não tem permissão para acessar esta área.',
        variant: 'destructive',
      })
    }
  }, [prontas, permitido, toast])

  if (!prontas) return null // espera a checagem resolver (rápido; uma consulta)
  if (!permitido) return <Navigate to="/admin" replace />
  return <>{children}</>
}
