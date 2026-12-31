import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { useState, useEffect, Suspense, lazy } from 'react'
import { Layout } from '@/components/Layout'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { useMainStore } from '@/stores/main'
import { useFinanceStore } from '@/stores/finance'
import { AuthProvider, useAuth, checkIsAdmin } from '@/hooks/use-auth'
import { PermissoesProvider } from '@/hooks/use-permissoes'
import { RotaProtegida } from '@/components/RotaProtegida'
import { useRealtime } from '@/hooks/use-realtime'
import { Toaster } from '@/components/ui/toaster'
import { useToast } from '@/hooks/use-toast'
import pb from '@/lib/pocketbase/client'
import { NotificationFloating } from '@/components/notifications/NotificationFloating'
import { OnboardingTour } from '@/components/OnboardingTour'

const Login = lazy(() => import('@/pages/Login'))
const Index = lazy(() => import('@/pages/Index'))
const PublicAssessment = lazy(() => import('@/pages/PublicAssessment'))
const PesquisaSatisfacaoPage = lazy(() => import('@/pages/PesquisaSatisfacao'))
const DiscAdmin = lazy(() => import('@/pages/admin/disc/DiscAdmin'))
const DiscResults = lazy(() => import('@/pages/admin/disc/DiscResults'))
const DiscAdminReport = lazy(() => import('@/pages/admin/disc/DiscAdminReport'))
const PublicDisc = lazy(() => import('@/pages/PublicDisc'))
const AssessmentAdmin = lazy(() => import('@/pages/AssessmentAdmin'))
const PesquisaAdmin = lazy(() => import('@/pages/PesquisaAdmin'))
const AssessmentReport = lazy(() => import('@/pages/AssessmentReport'))
const Agenda = lazy(() => import('@/pages/Agenda'))
const CRM = lazy(() => import('@/pages/CRM'))
const Clientes = lazy(() => import('@/pages/Clientes'))
const Privacidade = lazy(() => import('@/pages/Privacidade'))
const Financeiro = lazy(() => import('@/pages/Financeiro'))
const Biblioteca = lazy(() => import('@/pages/Biblioteca'))
const Propostas = lazy(() => import('@/pages/Propostas'))
const Contratos = lazy(() =>
  import('@/pages/ContratosMain').then((m) => ({ default: m.ContratosMainPage })),
)
const Relatorios = lazy(() => import('@/pages/Relatorios'))
const Usuarios = lazy(() => import('@/pages/Usuarios'))
const Recibos = lazy(() => import('@/pages/Recibos'))
const Configuracoes = lazy(() => import('@/pages/Configuracoes'))
const Prontuarios = lazy(() => import('@/pages/Prontuarios'))
const PaymentLogs = lazy(() => import('@/pages/admin/PaymentLogs'))
const FinancialAnalytics = lazy(() => import('@/pages/admin/FinancialAnalytics'))
const Agendar = lazy(() => import('@/pages/Agendar'))
const PortalAgenda = lazy(() => import('@/pages/portal/Agenda'))
const PortalAdvisor = lazy(() => import('@/pages/portal/MentorAdvisor'))
const PortalLayout = lazy(() => import('@/pages/portal/PortalLayout'))
const NotFound = lazy(() => import('@/pages/NotFound'))
const Sobre = lazy(() => import('@/pages/Sobre'))
const CentralRelatorios = lazy(() => import('@/pages/CentralRelatorios'))
const Calculadora = lazy(() => import('@/pages/Calculadora'))
const OrcamentosPage = lazy(() =>
  import('@/pages/Orcamentos').then((m) => ({ default: m.OrcamentosPage })),
)
const AssistenteComercial = lazy(() => import('@/pages/AssistenteComercial'))
const CaptacaoPublica = lazy(() => import('@/pages/CaptacaoPublica'))
const PainelComercial = lazy(() => import('@/pages/admin/PainelComercial'))
const ReformaTributaria = lazy(() => import('@/pages/ReformaTributaria'))
const ProdutosPage = lazy(() =>
  import('@/pages/estoque/Produtos').then((m) => ({ default: m.ProdutosPage })),
)
const EntradasEstoquePage = lazy(() =>
  import('@/pages/estoque/EntradasEstoque').then((m) => ({ default: m.EntradasEstoquePage })),
)
const VendasMateriaisPage = lazy(() =>
  import('@/pages/estoque/VendasMateriais').then((m) => ({ default: m.VendasMateriaisPage })),
)
const RelatoriosEstoquePage = lazy(() =>
  import('@/pages/estoque/RelatoriosEstoque').then((m) => ({ default: m.RelatoriosEstoquePage })),
)

const TermometroPublico = lazy(() => import('@/pages/TermometroPublico'))
const TermometroAdmin = lazy(() => import('@/pages/admin/saas/TermometroAdmin'))
const ProntidaoPublico = lazy(() => import('@/pages/ProntidaoPublico'))
const ProntidaoAdmin = lazy(() => import('@/pages/admin/saas/ProntidaoAdmin'))
const SfmAdmin = lazy(() =>
  import('@/pages/admin/saas/SfmAdmin').then((m) => ({ default: m.SfmAdminPage })),
)
const SfmParceiroPage = lazy(() =>
  import('@/pages/saas/SfmParceiro').then((m) => ({ default: m.SfmParceiroPage })),
)
const SaasDashboard = lazy(() => import('@/pages/admin/saas/SaasDashboard'))
const SaasSettings = lazy(() => import('@/pages/admin/saas/SaasSettings'))
const SaasResults = lazy(() => import('@/pages/admin/saas/SaasResults'))
const SaasLinks = lazy(() => import('@/pages/admin/saas/SaasLinks'))
const ProtensoraDashboardAdmin = lazy(() => import('@/pages/admin/saas/ProtensoraDashboard'))
const ProtensoraTrilhasAdmin = lazy(() => import('@/pages/admin/saas/ProtensoraTrilhas'))
const ProtensoraQuestoesAdmin = lazy(() => import('@/pages/admin/saas/ProtensoraQuestoes'))
const ProtensoraUnidadesAdmin = lazy(() => import('@/pages/admin/saas/ProtensoraUnidades'))
const ClientDashboard = lazy(() => import('@/pages/saas/Dashboard'))
const ClientProtensora = lazy(() => import('@/pages/saas/ClientProtensora'))
const ClientProtensoraTrilha = lazy(() => import('@/pages/saas/ClientProtensoraTrilha'))
const ClientProtensoraUnidade = lazy(() => import('@/pages/saas/ClientProtensoraUnidade'))
const ClientProtensoraResponder = lazy(() => import('@/pages/saas/ClientProtensoraResponder'))
const ClientStore = lazy(() => import('@/pages/saas/Store'))
const ClientAssessmentFlow = lazy(() => import('@/pages/saas/AssessmentFlow'))
const ClientResults = lazy(() => import('@/pages/saas/Results'))
const ClientProfile = lazy(() => import('@/pages/saas/Profile'))
const ClientBiblioteca = lazy(() => import('@/pages/saas/ClientBiblioteca'))
const SaasCreditsAdmin = lazy(() => import('@/pages/admin/saas/SaasCreditsAdmin'))
const ProtensoraNiveisAdmin = lazy(() => import('@/pages/admin/saas/ProtensoraNiveisAdmin'))
const ProtensoraConquistasAdmin = lazy(() => import('@/pages/admin/saas/ProtensoraConquistasAdmin'))
const ProtensoraParticipantesAdmin = lazy(
  () => import('@/pages/admin/saas/ProtensoraParticipantesAdmin'),
)
const ProtensoraCaminhosAdmin = lazy(() => import('@/pages/admin/saas/ProtensoraCaminhosAdmin'))

export function FullPageLoader() {
  return (
    <div className="flex h-screen w-full items-center justify-center bg-background">
      <div className="flex flex-col items-center gap-5">
        <div className="relative">
          <div className="w-16 h-16 border-4 border-primary/20 rounded-full"></div>
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
          </div>
        </div>
        <div className="text-center space-y-1">
          <h2 className="text-lg font-bold text-foreground">Aguarde um momento...</h2>
        </div>
      </div>
    </div>
  )
}

function AuthGuard({
  children,
  requireAdmin = false,
  requireClient = false,
  requireMentee = false,
  requiredPermission,
}: {
  children: React.ReactNode
  requireAdmin?: boolean
  requireClient?: boolean
  requireMentee?: boolean
  requiredPermission?: 'links' | 'agenda' | 'credits' | 'reports' | 'buy_credits'
}) {
  const { user, loading } = useAuth()
  const location = useLocation()
  const { toast } = useToast()
  const [toastFired, setToastFired] = useState(false)
  const [timedOut, setTimedOut] = useState(false)

  const valid = pb.authStore.isValid
  const currentUser = user || pb.authStore.record

  const isAdmin = currentUser
    ? checkIsAdmin(currentUser) ||
      String(currentUser.email || '')
        .toLowerCase()
        .trim() === 'flavio@trendconsultoria.com.br'
    : false
  const isClient = currentUser?.role === 'client'
  const isMentee = currentUser?.role === 'mentee' || (!!currentUser && !isAdmin && !isClient)

  const hasPerm = requiredPermission
    ? (() => {
        const perms = currentUser?.permissions
        if (!perms || typeof perms !== 'object') return true
        const legacyMap: Record<string, string[]> = {
          links: ['saas.disc', 'saas.assessment'],
          agenda: ['mentoria.agenda'],
          buy_credits: ['saas.creditos'],
          credits: ['saas.creditos'],
          reports: ['saas.disc', 'saas.assessment'],
        }
        if (legacyMap[requiredPermission]) {
          return legacyMap[requiredPermission].some((p) => {
            const [g, k] = p.split('.')
            return perms[g]?.[k] !== false
          })
        }
        return perms[requiredPermission] !== false
      })()
    : true

  // Segurança: nunca deixar a rota presa no loader — se a verificação de sessão
  // demorar demais (rede lenta/instável), libera a tela; o guard valida de novo.
  // (setLoading é do AuthProvider e não pode ser alterado daqui — usamos estado local.)
  useEffect(() => {
    if (!loading) return
    const timeout = window.setTimeout(() => setTimedOut(true), 8000)
    return () => window.clearTimeout(timeout)
  }, [loading])

  useEffect(() => {
    if (currentUser) {
      const theme = currentUser.preferences?.theme || 'light'
      const root = window.document.documentElement

      const applyTheme = () => {
        root.classList.remove('light', 'dark')
        if (theme === 'system') {
          const systemTheme = window.matchMedia('(prefers-color-scheme: dark)').matches
            ? 'dark'
            : 'light'
          root.classList.add(systemTheme)
        } else {
          root.classList.add(theme)
        }
      }

      applyTheme()

      if (theme === 'system') {
        const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
        const listener = () => applyTheme()
        mediaQuery.addEventListener('change', listener)
        return () => mediaQuery.removeEventListener('change', listener)
      }
    }
  }, [currentUser?.preferences?.theme])

  useEffect(() => {
    if (!loading && valid && currentUser && !toastFired) {
      if (requireAdmin && !isAdmin) {
        toast({
          description: 'Acesso restrito: você não tem permissão para acessar esta área.',
          variant: 'destructive',
        })
        setToastFired(true)
      } else if (requiredPermission && !hasPerm && !isAdmin) {
        toast({
          description: 'Acesso restrito: módulo desabilitado para o seu perfil.',
          variant: 'destructive',
        })
        setToastFired(true)
      }
    }
  }, [
    loading,
    valid,
    currentUser,
    requireAdmin,
    isAdmin,
    requiredPermission,
    hasPerm,
    toastFired,
    toast,
  ])

  if (loading && !timedOut) return <FullPageLoader />

  if (!valid || !currentUser) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  if (requireAdmin && !isAdmin) {
    return <Navigate to={isMentee ? '/dashboard' : '/portal'} replace />
  }

  if (requireClient && !isClient && !isAdmin) {
    return <Navigate to={isMentee ? '/dashboard' : '/admin'} replace />
  }

  if (requireMentee && !isMentee && !isAdmin) {
    return <Navigate to={isClient ? '/portal' : '/admin'} replace />
  }

  // Ensure admin bypass for /saas/credits explicitly
  if (isAdmin && location.pathname.startsWith('/saas/credits')) {
    return <>{children}</>
  }

  if (requiredPermission && !hasPerm && !isAdmin) {
    if (isClient) return <Navigate to="/portal" replace />
    if (
      isMentee &&
      requiredPermission === 'agenda' &&
      location.pathname.includes('/portal/agenda')
    ) {
      return (
        <div className="flex flex-col items-center justify-center h-screen bg-background text-center p-6">
          <div className="w-16 h-16 bg-destructive/10 text-destructive rounded-full flex items-center justify-center mb-4 text-2xl font-bold">
            !
          </div>
          <h2 className="text-2xl font-bold text-foreground mb-2">Acesso Restrito</h2>
          <p className="text-muted-foreground max-w-md">
            O módulo de agenda foi desabilitado para o seu perfil. Entre em contato com o suporte
            para mais informações.
          </p>
        </div>
      )
    }
    return <Navigate to={isMentee ? '/dashboard' : '/portal'} replace />
  }

  return <>{children}</>
}

function RouteTracker() {
  const location = useLocation()
  const setCurrentPath = useMainStore((state) => state.setCurrentPath)

  useEffect(() => {
    setCurrentPath(location.pathname)
  }, [location.pathname, setCurrentPath])

  // Enforce AuthGuard Continuity by preventing unexpected native form submissions
  // that would cause the browser to navigate to root '/' during or after a save operation.
  useEffect(() => {
    const handleGlobalSubmit = (e: SubmitEvent) => {
      const form = e.target as HTMLFormElement
      if (!e.defaultPrevented && !form.hasAttribute('action')) {
        e.preventDefault()
      }
    }
    document.addEventListener('submit', handleGlobalSubmit)
    return () => document.removeEventListener('submit', handleGlobalSubmit)
  }, [])

  useEffect(() => {
    const updateSupportLinks = () => {
      const isSupport = (el: Element) => {
        const text = el.textContent?.toLowerCase().trim() || ''
        const href = el.getAttribute('href') || ''
        return (
          text === 'suporte' ||
          text === 'ajuda' ||
          text === 'contact support' ||
          text.includes('falar com suporte') ||
          text.includes('fale conosco') ||
          href.includes('suporte') ||
          href.includes('support')
        )
      }

      document.querySelectorAll('a').forEach((a) => {
        if (isSupport(a) && a.getAttribute('href') !== 'https://wa.me/5543996291060') {
          a.setAttribute('href', 'https://wa.me/5543996291060')
          a.setAttribute('target', '_blank')
          a.onclick = (e) => {
            e.stopPropagation()
          }
        }
      })

      document.querySelectorAll('button').forEach((btn) => {
        if (isSupport(btn) && !btn.hasAttribute('data-support-bound')) {
          btn.setAttribute('data-support-bound', 'true')
          btn.onclick = (e) => {
            e.preventDefault()
            e.stopPropagation()
            window.open('https://wa.me/5543996291060', '_blank')
          }
        }
      })
    }

    updateSupportLinks()
    const observer = new MutationObserver(updateSupportLinks)
    observer.observe(document.body, { childList: true, subtree: true })

    return () => observer.disconnect()
  }, [location.pathname])

  return null
}

function EnvGuard({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}

function GlobalSubscriptions() {
  const {
    fetchTransactions,
    fetchDeals,
    fetchAgendamentos,
    fetchTimeSlots,
    fetchMenteesAndClients,
  } = useMainStore()
  const { fetchContas } = useFinanceStore()
  const { user } = useAuth()
  const { toast } = useToast()
  const isAuthenticated = !!user
  const isAdmin = user
    ? checkIsAdmin(user) || user.email === 'flavio@trendconsultoria.com.br'
    : false

  useRealtime(
    'v1_transactions',
    (e) => {
      if (e.action === 'delete') {
        useMainStore.setState((s) => ({
          transactions: s.transactions.filter((t) => t.id !== e.record.id),
        }))
      } else {
        fetchTransactions()
      }
    },
    isAuthenticated && isAdmin,
  )

  useRealtime(
    'v1_contas_financeiras',
    () => {
      fetchContas()
    },
    isAuthenticated && isAdmin,
  )

  useRealtime(
    'v1_deals',
    (e) => {
      if (e.action === 'delete') {
        useMainStore.setState((s) => ({
          deals: s.deals.filter((d) => d.id !== e.record.id),
        }))
      } else {
        fetchDeals()
      }
    },
    isAuthenticated && isAdmin,
  )

  useRealtime(
    'v1_agendamentos',
    (e) => {
      if (e.action === 'delete') {
        useMainStore.setState((s) => ({
          agendamentos: s.agendamentos.filter((a) => a.id !== e.record.id),
        }))
      } else {
        fetchAgendamentos()
      }
      if (isAdmin && e.action === 'create') {
        toast({
          title: 'Novo Agendamento Recebido',
          description: `O cliente ${e.record.cliente_nome} acabou de agendar uma sessão.`,
        })
      }
    },
    isAuthenticated && isAdmin,
  )

  useRealtime(
    'v1_time_slots',
    (e) => {
      if (e.action === 'delete') {
        useMainStore.setState((s) => ({
          timeSlots: s.timeSlots.filter((t) => t.id !== e.record.id),
        }))
      } else {
        fetchTimeSlots()
      }
    },
    isAuthenticated,
  )

  useRealtime(
    'users',
    (e) => {
      if (user && e.record.id === user.id) {
        pb.collection('users')
          .authRefresh()
          .catch(() => {})
      }
    },
    isAuthenticated,
  )

  useRealtime(
    'v1_saas_credit_purchases',
    (e) => {
      if (user && e.record.client === user.id && e.action === 'update') {
        if (e.record.status === 'cancelado') {
          toast({
            title: 'Aviso',
            description: 'Ocorreu um problema com seu pagamento. Verifique o histórico de pedidos.',
            variant: 'destructive',
          })
        }
        // The success toast is now handled via v1_notifications to satisfy the acceptance criteria
      }
    },
    isAuthenticated,
  )

  useRealtime(
    'v1_notifications',
    (e) => {
      if (e.action === 'create' && e.record.user_id === user?.id && !e.record.is_read) {
        toast({
          title: e.record.title,
          description: e.record.message,
        })
      }
    },
    isAuthenticated,
  )

  useEffect(() => {
    if (user && !isAdmin) {
      const styles = []
      const perms = user.permissions || {}
      const saasPerms = perms.saas || {}
      const mentoriaPerms = perms.mentoria || {}

      if (saasPerms.creditos === false || perms.buy_credits === false || perms.credits === false) {
        styles.push(
          `a[href*="/saas/credits"], a[href*="/comprar-creditos"] { display: none !important; }`,
        )
      }
      if (saasPerms.disc === false && saasPerms.assessment === false) {
        styles.push(`a[href*="/dashboard/results"] { display: none !important; }`)
      }
      if (perms.reports === false && saasPerms.disc === false && saasPerms.assessment === false) {
        styles.push(`a[href*="/dashboard/results"] { display: none !important; }`)
      }
      if (mentoriaPerms.agenda === false || perms.agenda === false) {
        styles.push(`a[href*="/portal/agenda"] { display: none !important; }`)
      }
      if (saasPerms.disc === false && saasPerms.assessment === false && perms.links === false) {
        styles.push(`a[href*="/dashboard/assessment"] { display: none !important; }`)
      }

      if (styles.length > 0) {
        const styleEl = document.createElement('style')
        styleEl.id = 'dynamic-permissions-styles'
        styleEl.innerHTML = styles.join('\n')
        document.head.appendChild(styleEl)
        return () => {
          document.getElementById('dynamic-permissions-styles')?.remove()
        }
      }
    }
  }, [user, isAdmin])

  useRealtime(
    'v1_sessoes',
    (e) => {
      if (e.action === 'delete') {
        useMainStore.setState((s) => ({
          clientSessions: s.clientSessions.filter((sess) => sess.id !== e.record.id),
          mentees: s.mentees.map((m) => ({
            ...m,
            sessions: (m.sessions || []).filter((sess) => sess.id !== e.record.id),
          })),
          clients: s.clients.map((c) => ({
            ...c,
            sessions: (c.sessions || []).filter((sess) => sess.id !== e.record.id),
          })),
        }))
      } else {
        fetchMenteesAndClients()
      }
    },
    isAuthenticated,
  )

  return null
}

function SobreWrapper() {
  const { user } = useAuth()
  const currentUser = user || pb.authStore.record
  const isAdmin = checkIsAdmin(currentUser)
  const isMentee = currentUser?.role === 'mentee'

  if (isAdmin || isMentee) {
    return <Layout />
  }
  return <PortalLayout />
}

function RootRedirect() {
  const { user } = useAuth()
  const currentUser = user || pb.authStore.record

  if (!currentUser) {
    return <Navigate to="/login" replace />
  }

  const isAdmin =
    checkIsAdmin(currentUser) ||
    String(currentUser.email || '')
      .toLowerCase()
      .trim() === 'flavio@trendconsultoria.com.br'
  const isClient = currentUser.role === 'client'

  if (isAdmin) return <Navigate to="/admin" replace />
  if (isClient) return <Navigate to="/portal" replace />

  // Fallback to dashboard for mentee or default users
  return <Navigate to="/dashboard" replace />
}

export default function App() {
  return (
    <EnvGuard>
      <AuthProvider>
        <BrowserRouter>
          <RouteTracker />
          <GlobalSubscriptions />
          <Suspense fallback={<FullPageLoader />}>
            <Routes>
              <Route
                path="/"
                element={
                  <AuthGuard>
                    <RootRedirect />
                  </AuthGuard>
                }
              />

              <Route path="/login" element={<Login />} />

              {/* Agendamento público para clientes */}
              <Route path="/agendar" element={<Agendar />} />

              <Route path="/assessment/:slug" element={<PublicAssessment />} />
              <Route path="/disc/:token" element={<PublicDisc />} />
              <Route path="/pesquisa" element={<PesquisaSatisfacaoPage />} />
              <Route path="/captacao" element={<CaptacaoPublica />} />
              <Route path="/termometro" element={<TermometroPublico />} />
              <Route path="/prontidao" element={<ProntidaoPublico />} />
              <Route path="/privacidade" element={<Privacidade />} />

              <Route path="/portal/login" element={<Navigate to="/login" replace />} />

              <Route
                path="/portal"
                element={
                  <AuthGuard requireClient>
                    <PortalLayout />
                  </AuthGuard>
                }
              >
                <Route index element={<Navigate to="agenda" replace />} />
                <Route
                  path="agenda"
                  element={
                    <AuthGuard requiredPermission="agenda">
                      <Agenda />
                    </AuthGuard>
                  }
                />
                <Route path="advisor" element={<PortalAdvisor />} />
              </Route>

              {/* Rotas administrativas protegidas */}
              <Route
                path="/admin/disc/report/:id"
                element={
                  <AuthGuard requireAdmin>
                    <DiscAdminReport />
                  </AuthGuard>
                }
              />
              <Route
                path="/admin/assessments/report/:id"
                element={
                  <AuthGuard requireAdmin>
                    <AssessmentReport />
                  </AuthGuard>
                }
              />
              <Route
                path="/admin"
                element={
                  <AuthGuard requireAdmin>
                    <Layout />
                  </AuthGuard>
                }
              >
                <Route index element={<Index />} />
                <Route path="dashboard" element={<SaasDashboard />} />
                <Route
                  path="agenda"
                  element={
                    <RotaProtegida funcionalidade="agenda">
                      <Agenda />
                    </RotaProtegida>
                  }
                />
                <Route
                  path="clientes"
                  element={
                    <RotaProtegida funcionalidade="clientes">
                      <Clientes />
                    </RotaProtegida>
                  }
                />
                <Route
                  path="funil"
                  element={
                    <RotaProtegida funcionalidade="crm">
                      <CRM />
                    </RotaProtegida>
                  }
                />
                <Route
                  path="painel-comercial"
                  element={
                    <RotaProtegida funcionalidade="painel_comercial">
                      <PainelComercial />
                    </RotaProtegida>
                  }
                />
                <Route path="assistente" element={<AssistenteComercial />} />
                <Route
                  path="propostas"
                  element={
                    <RotaProtegida funcionalidade="propostas">
                      <Propostas />
                    </RotaProtegida>
                  }
                />
                <Route
                  path="contratos"
                  element={
                    <RotaProtegida funcionalidade="contratos">
                      <Contratos />
                    </RotaProtegida>
                  }
                />
                <Route
                  path="financeiro"
                  element={
                    <RotaProtegida funcionalidade="financeiro">
                      <Financeiro />
                    </RotaProtegida>
                  }
                />
                <Route path="reforma-tributaria" element={<ReformaTributaria />} />
                <Route
                  path="biblioteca"
                  element={
                    <RotaProtegida funcionalidade="biblioteca">
                      <Biblioteca />
                    </RotaProtegida>
                  }
                />
                <Route
                  path="relatorios"
                  element={
                    <RotaProtegida funcionalidade="relatorios">
                      <Relatorios />
                    </RotaProtegida>
                  }
                />
                <Route path="analytics" element={<FinancialAnalytics />} />
                <Route path="logs" element={<PaymentLogs />} />
                <Route
                  path="prontuarios"
                  element={
                    <RotaProtegida funcionalidade="prontuarios">
                      <Prontuarios />
                    </RotaProtegida>
                  }
                />
                <Route path="recibos" element={<Recibos />} />
                <Route path="central-relatorios" element={<CentralRelatorios />} />
                <Route path="calculadora" element={<Calculadora />} />
                <Route
                  path="orcamentos"
                  element={
                    <RotaProtegida funcionalidade="orcamentos">
                      <OrcamentosPage />
                    </RotaProtegida>
                  }
                />
                <Route
                  path="pesquisa-satisfacao"
                  element={
                    <RotaProtegida funcionalidade="pesquisa_satisfacao">
                      <PesquisaAdmin />
                    </RotaProtegida>
                  }
                />
                <Route
                  path="assessments"
                  element={
                    <RotaProtegida funcionalidade="saas_diagnosticos">
                      <AssessmentAdmin />
                    </RotaProtegida>
                  }
                />
                <Route
                  path="disc"
                  element={
                    <RotaProtegida funcionalidade="saas_diagnosticos">
                      <DiscAdmin />
                    </RotaProtegida>
                  }
                />
                <Route
                  path="disc/results"
                  element={
                    <RotaProtegida funcionalidade="saas_diagnosticos">
                      <DiscResults />
                    </RotaProtegida>
                  }
                />
                <Route
                  path="painel"
                  element={
                    <RotaProtegida funcionalidade="usuarios">
                      <Usuarios />
                    </RotaProtegida>
                  }
                />
                <Route
                  path="configuracoes"
                  element={
                    <RotaProtegida funcionalidade="configuracoes">
                      <Configuracoes />
                    </RotaProtegida>
                  }
                />
                <Route
                  path="estoque/produtos"
                  element={
                    <RotaProtegida funcionalidade="estoque">
                      <ProdutosPage />
                    </RotaProtegida>
                  }
                />
                <Route
                  path="estoque/entradas"
                  element={
                    <RotaProtegida funcionalidade="estoque">
                      <EntradasEstoquePage />
                    </RotaProtegida>
                  }
                />
                <Route
                  path="estoque/vendas"
                  element={
                    <RotaProtegida funcionalidade="estoque">
                      <VendasMateriaisPage />
                    </RotaProtegida>
                  }
                />
                <Route
                  path="estoque/relatorios"
                  element={
                    <RotaProtegida funcionalidade="estoque">
                      <RelatoriosEstoquePage />
                    </RotaProtegida>
                  }
                />
                <Route path="saas/dashboard" element={<Navigate to="/admin/dashboard" replace />} />
                <Route path="saas/packages" element={<SaasSettings />} />
                <Route path="saas/settings" element={<SaasSettings />} />
                <Route
                  path="saas/results"
                  element={
                    <RotaProtegida funcionalidade="saas_diagnosticos">
                      <SaasResults />
                    </RotaProtegida>
                  }
                />
                <Route
                  path="saas/protensora"
                  element={
                    <RotaProtegida funcionalidade="protensora">
                      <ProtensoraDashboardAdmin />
                    </RotaProtegida>
                  }
                />
                <Route
                  path="saas/protensora/trilhas"
                  element={
                    <RotaProtegida funcionalidade="protensora">
                      <ProtensoraTrilhasAdmin />
                    </RotaProtegida>
                  }
                />
                <Route
                  path="saas/protensora/modulos/:moduloId/unidades"
                  element={
                    <RotaProtegida funcionalidade="protensora">
                      <ProtensoraUnidadesAdmin />
                    </RotaProtegida>
                  }
                />
                <Route
                  path="saas/protensora/unidades/:unidadeId/questoes"
                  element={
                    <RotaProtegida funcionalidade="protensora">
                      <ProtensoraQuestoesAdmin />
                    </RotaProtegida>
                  }
                />
                <Route
                  path="saas/protensora/niveis"
                  element={
                    <RotaProtegida funcionalidade="protensora">
                      <ProtensoraNiveisAdmin />
                    </RotaProtegida>
                  }
                />
                <Route
                  path="saas/protensora/conquistas"
                  element={
                    <RotaProtegida funcionalidade="protensora">
                      <ProtensoraConquistasAdmin />
                    </RotaProtegida>
                  }
                />
                <Route
                  path="saas/protensora/participantes"
                  element={
                    <RotaProtegida funcionalidade="protensora">
                      <ProtensoraParticipantesAdmin />
                    </RotaProtegida>
                  }
                />
                <Route
                  path="saas/protensora/caminhos"
                  element={
                    <RotaProtegida funcionalidade="protensora">
                      <ProtensoraCaminhosAdmin />
                    </RotaProtegida>
                  }
                />
                <Route
                  path="saas/links"
                  element={
                    <RotaProtegida funcionalidade="saas_diagnosticos">
                      <SaasLinks />
                    </RotaProtegida>
                  }
                />
                <Route
                  path="saas/termometro"
                  element={
                    <RotaProtegida funcionalidade="saas_diagnosticos">
                      <TermometroAdmin />
                    </RotaProtegida>
                  }
                />
                <Route
                  path="saas/prontidao"
                  element={
                    <RotaProtegida funcionalidade="saas_diagnosticos">
                      <ProntidaoAdmin />
                    </RotaProtegida>
                  }
                />
                <Route path="saas/credits" element={<SaasCreditsAdmin />} />
                <Route
                  path="sfm"
                  element={
                    <RotaProtegida funcionalidade="saas_diagnosticos">
                      <SfmAdmin />
                    </RotaProtegida>
                  }
                />
              </Route>

              <Route element={<Layout />}>
                <Route path="/parceiro" element={<SfmParceiroPage />} />
              </Route>

              <Route
                path="/dashboard"
                element={
                  <AuthGuard requireMentee>
                    <Layout />
                  </AuthGuard>
                }
              >
                <Route index element={<ClientDashboard />} />
                <Route path="store" element={<Navigate to="/saas/credits" replace />} />
                <Route
                  path="assessment/:id"
                  element={
                    <AuthGuard requiredPermission="links">
                      <ClientAssessmentFlow />
                    </AuthGuard>
                  }
                />
                <Route
                  path="results"
                  element={
                    <AuthGuard requiredPermission="reports">
                      <ClientResults />
                    </AuthGuard>
                  }
                />
                <Route path="profile" element={<ClientProfile />} />
                <Route path="biblioteca" element={<Biblioteca />} />
                <Route path="protensora" element={<ClientProtensora />} />
                <Route path="protensora/trilha/:trilhaId" element={<ClientProtensoraTrilha />} />
                <Route path="protensora/unidade/:unidadeId" element={<ClientProtensoraUnidade />} />
                <Route path="protensora/modulo/:moduloId" element={<ClientProtensoraResponder />} />
              </Route>

              <Route
                path="/saas/credits"
                element={
                  <AuthGuard requireMentee requiredPermission="buy_credits">
                    <Layout />
                  </AuthGuard>
                }
              >
                <Route index element={<ClientStore />} />
              </Route>

              <Route path="/comprar-creditos" element={<Navigate to="/saas/credits" replace />} />

              <Route
                path="/sobre"
                element={
                  <AuthGuard>
                    <SobreWrapper />
                  </AuthGuard>
                }
              >
                <Route index element={<Sobre />} />
              </Route>

              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
        <NotificationFloating />
        <OnboardingTour />
        <PermissoesProvider />
      </AuthProvider>
      <Toaster />
    </EnvGuard>
  )
}
