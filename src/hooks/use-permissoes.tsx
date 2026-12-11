// Provider que carrega o registro de permissões granulares do usuário logado
// (coleção v1_user_permissions) e o injeta no objeto user (__permissoes) para
// as checagens de menu/rota/botão. Admin e quem não tem registro não são
// afetados — comportamento idêntico ao de hoje.
import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import pb from '@/lib/pocketbase/client'
import { useAuth } from '@/hooks/use-auth'
import { carregarMinhasPermissoes, type PermissaoUsuario } from '@/lib/permissoes'

interface PermissoesContexto {
  permissoes: PermissaoUsuario | null
  recarregar: () => Promise<void>
  carregando: boolean
}

const Ctx = createContext<PermissoesContexto>({
  permissoes: null,
  recarregar: async () => {},
  carregando: false,
})

export function PermissoesProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth()
  const [permissoes, setPermissoes] = useState<PermissaoUsuario | null>(null)
  const [carregando, setCarregando] = useState(false)

  const recarregar = useCallback(async () => {
    if (!user) {
      setPermissoes(null)
      return
    }
    setCarregando(true)
    const p = await carregarMinhasPermissoes()
    setPermissoes(p)
    setCarregando(false)
  }, [user])

  useEffect(() => {
    recarregar()
  }, [recarregar])

  // Injeta no objeto user para hasPermission/podeFazer consultarem direto.
  useEffect(() => {
    if (user) (user as any).__permissoes = permissoes
  }, [user, permissoes])

  return <Ctx.Provider value={{ permissoes, recarregar, carregando }}>{children}</Ctx.Provider>
}

export function usePermissoes() {
  return useContext(Ctx)
}

/** true enquanto o usuário está ativo e as permissões já foram resolvidas. */
export function usePermissoesProntas() {
  const { user } = useAuth()
  const { carregando } = usePermissoes()
  return !!user && !carregando
}
