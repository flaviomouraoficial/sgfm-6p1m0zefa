// Matriz de permissões granulares por usuário — Flávio.
//
// Cada funcionalidade do sistema tem quatro operações (consultar, criar,
// alterar, excluir). O admin marca por usuário o que ele pode fazer em cada
// uma, e escolhe quais funis do CRM o usuário pode acessar.
//
// PRINCÍPIOS
//   - admin (role='admin') sempre tem acesso total; a matriz não se aplica.
//   - Usuário SEM registro na coleção v1_user_permissions se comporta
//     exatamente como hoje: tudo liberado no que já valia antes. A matriz
//     só restringe quem TEM registro.
//   - "consultar=false" esconde o menu, bloqueia a rota e o servidor nega.
import pb from '@/lib/pocketbase/client'
import { checkIsAdmin } from '@/hooks/use-auth'

export type Operacao = 'consultar' | 'criar' | 'alterar' | 'excluir'

export interface FuncionalidadeDef {
  key: string
  label: string
  /** rota que exige permissão de consultar (bloqueio de acesso direto) */
  rota?: string
  /** rotas de leitura/escrita do serviço (prefixo) para o guard de rota */
  rotas?: string[]
}

/** Funcionalidades cobertas pela matriz, na ordem de exibição no admin. */
export const FUNCIONALIDADES: FuncionalidadeDef[] = [
  { key: 'crm', label: 'CRM / Funil de Vendas', rota: '/admin/funil' },
  { key: 'painel_comercial', label: 'Painel Comercial', rota: '/admin/painel-comercial' },
  { key: 'clientes', label: 'Clientes', rota: '/admin/clientes' },
  { key: 'agenda', label: 'Agenda', rota: '/admin/agenda' },
  { key: 'financeiro', label: 'Financeiro', rota: '/admin/financeiro' },
  { key: 'orcamentos', label: 'Orçamentos', rota: '/admin/orcamentos' },
  { key: 'propostas', label: 'Propostas', rota: '/admin/propostas' },
  { key: 'contratos', label: 'Contratos', rota: '/admin/contratos' },
  {
    key: 'pesquisa_satisfacao',
    label: 'Pesquisa de Satisfação',
    rota: '/admin/pesquisa-satisfacao',
  },
  { key: 'protensora', label: 'Protensora', rota: '/admin/saas/protensora' },
  {
    key: 'saas_diagnosticos',
    label: 'SaaS / Diagnósticos (DISC, Assessment, Links)',
    rota: '/admin/disc',
  },
  { key: 'estoque', label: 'Estoque', rota: '/admin/estoque/produtos' },
  { key: 'relatorios', label: 'Relatórios', rota: '/admin/relatorios' },
  { key: 'biblioteca', label: 'Biblioteca', rota: '/admin/biblioteca' },
  { key: 'prontuarios', label: 'Prontuários', rota: '/admin/prontuarios' },
  { key: 'configuracoes', label: 'Configurações', rota: '/admin/configuracoes' },
  { key: 'usuarios', label: 'Painel Administrativo / Usuários', rota: '/admin/painel' },
]

export const OPERACOES: { key: Operacao; label: string }[] = [
  { key: 'consultar', label: 'Consultar' },
  { key: 'criar', label: 'Incluir' },
  { key: 'alterar', label: 'Alterar' },
  { key: 'excluir', label: 'Excluir' },
]

export type MatrizPermissoes = Record<string, Partial<Record<Operacao, boolean>>>

export interface PermissaoUsuario {
  id: string
  user_id: string
  permissoes: MatrizPermissoes
  funis_autorizados: string[] | null
}

export function matrizVazia(): MatrizPermissoes {
  const m: MatrizPermissoes = {}
  for (const f of FUNCIONALIDADES) m[f.key] = {}
  return m
}

/** Matriz com tudo marcado (usada ao criar um registro novo no admin). */
export function matrizCompleta(): MatrizPermissoes {
  const m: MatrizPermissoes = {}
  for (const f of FUNCIONALIDADES) {
    m[f.key] = { consultar: true, criar: true, alterar: true, excluir: true }
  }
  return m
}

/** Busca o registro de permissões do usuário logado (null se não tem). */
export async function carregarMinhasPermissoes(): Promise<PermissaoUsuario | null> {
  try {
    const userId = pb.authStore.record?.id
    if (!userId) return null
    const rec = await pb.collection('v1_user_permissions').getFirstListItem(`user_id = "${userId}"`)
    return {
      id: rec.id,
      user_id: rec.user_id,
      permissoes: (rec.permissoes || {}) as MatrizPermissoes,
      funis_autorizados: (rec.funis_autorizados as string[]) ?? null,
    }
  } catch {
    return null
  }
}

/** Lista todos os registros de permissões (admin). */
export async function listarPermissoes(): Promise<PermissaoUsuario[]> {
  const recs = await pb.collection('v1_user_permissions').getFullList()
  return recs.map((rec: any) => ({
    id: rec.id,
    user_id: typeof rec.user_id === 'string' ? rec.user_id : rec.user_id?.id,
    permissoes: (rec.permissoes || {}) as MatrizPermissoes,
    funis_autorizados: (rec.funis_autorizados as string[]) ?? null,
  }))
}

export async function salvarPermissoes(
  userId: string,
  permissoes: MatrizPermissoes,
  funisAutorizados: string[] | null,
  atualizadoPor: string,
): Promise<void> {
  const payload = {
    user_id: userId,
    permissoes,
    funis_autorizados: funisAutorizados,
    atualizado_por: atualizadoPor,
  }
  const existente = await pb
    .collection('v1_user_permissions')
    .getFirstListItem(`user_id = "${userId}"`)
    .catch(() => null)
  if (existente) {
    await pb.collection('v1_user_permissions').update(existente.id, payload)
  } else {
    await pb.collection('v1_user_permissions').create(payload)
  }
}

/** Busca as permissões de um usuário específico (admin, para abrir a matriz). */
export async function buscarPermissoesDoUsuario(userId: string): Promise<PermissaoUsuario | null> {
  try {
    const rec = await pb.collection('v1_user_permissions').getFirstListItem(`user_id = "${userId}"`)
    return {
      id: rec.id,
      user_id: typeof rec.user_id === 'string' ? rec.user_id : rec.user_id?.id,
      permissoes: (rec.permissoes || {}) as MatrizPermissoes,
      funis_autorizados: (rec.funis_autorizados as string[]) ?? null,
    }
  } catch {
    return null
  }
}

export async function excluirPermissoes(userId: string): Promise<void> {
  const existente = await pb
    .collection('v1_user_permissions')
    .getFirstListItem(`user_id = "${userId}"`)
    .catch(() => null)
  if (existente) await pb.collection('v1_user_permissions').delete(existente.id)
}

// ---------------------------------------------------------------------------
// Verificação (usada em menus, rotas e botões)
// ---------------------------------------------------------------------------

/** E-mails do dono do sistema — bypass total, convenção do projeto (use-auth). */
const EMAILS_DONO = ['flavio@trendconsultoria.com.br']

export function podeFazer(user: any, funcionalidade: string, operacao: Operacao): boolean {
  if (!user) return false
  if (user.role === 'admin') return true // admin: acesso total, sem configurar nada
  if (EMAILS_DONO.includes(user.email || '')) return true // dono: acesso total
  const perms = user.__permissoes
  if (!perms || !perms.permissoes) return true // sem registro = comportamento atual
  const f = perms.permissoes[funcionalidade]
  if (!f) return true // funcionalidade não listada no registro = liberada
  if (f[operacao] === undefined) return true // operação não marcada = liberada
  return !!f[operacao]
}

export const podeConsultar = (u: any, f: string) => podeFazer(u, f, 'consultar')
export const podeCriar = (u: any, f: string) => podeFazer(u, f, 'criar')
export const podeAlterar = (u: any, f: string) => podeFazer(u, f, 'alterar')
export const podeExcluir = (u: any, f: string) => podeFazer(u, f, 'excluir')

/** Funis que o usuário pode ver; null = todos (comportamento atual). */
export function funisAutorizados(user: any): string[] | null {
  if (!user) return null
  if (user.role === 'admin') return null // admin: todos os funis
  if (EMAILS_DONO.includes(user.email || '')) return null
  const perms = user.__permissoes
  if (!perms) return null
  return perms.funis_autorizados // null = todos; [] = nenhum; array = só esses
}
