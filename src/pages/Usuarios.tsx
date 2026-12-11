import { useState, useEffect } from 'react'
import pb from '@/lib/pocketbase/client'
import { usersService } from '@/services/users'
import { useRealtime } from '@/hooks/use-realtime'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Plus, Edit2, Trash2, ShieldCheck, User } from 'lucide-react'
import { useToast } from '@/hooks/use-toast'
import { useAuth } from '@/hooks/use-auth'
import { UserDialog } from '@/components/users/UserDialog'
import { AccessProfilesManager } from '@/components/users/AccessProfilesManager'
import { DialogPermissoesUsuario } from '@/components/users/DialogPermissoesUsuario'
import { buscarPermissoesDoUsuario, type MatrizPermissoes } from '@/lib/permissoes'

type Profile = {
  id: string
  email: string
  role: string
  plan?: string
  created: string
}

export default function Usuarios() {
  const { user: usuarioLogado } = useAuth()
  const [users, setUsers] = useState<Profile[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingUser, setEditingUser] = useState<Profile | null>(null)
  const [permissoesAlvo, setPermissoesAlvo] = useState<Profile | null>(null)
  const [permissoesIniciais, setPermissoesIniciais] = useState<MatrizPermissoes | null>(null)
  const [funisIniciais, setFunisIniciais] = useState<string[] | null>(null)
  const [dialogPermissoesOpen, setDialogPermissoesOpen] = useState(false)
  const { toast } = useToast()

  const abrirPermissoes = async (user: Profile) => {
    setPermissoesAlvo(user)
    setPermissoesIniciais(null)
    setFunisIniciais(null)
    const reg = await buscarPermissoesDoUsuario(user.id)
    setPermissoesIniciais(reg?.permissoes ?? null)
    setFunisIniciais(reg?.funis_autorizados ?? null)
    setDialogPermissoesOpen(true)
  }

  const fetchUsers = async () => {
    try {
      const records = await pb.collection('users').getFullList<Profile>({ sort: '-created' })
      setUsers(records)
    } catch (error: any) {
      toast({
        title: 'Erro ao carregar usuários',
        description: error.message,
        variant: 'destructive',
      })
    }
    setLoading(false)
  }

  useEffect(() => {
    fetchUsers()
  }, [])

  useRealtime('users', () => {
    fetchUsers()
  })

  const handleCreate = () => {
    setEditingUser(null)
    setDialogOpen(true)
  }

  const handleEdit = (user: Profile) => {
    setEditingUser(user)
    setDialogOpen(true)
  }

  const handleDelete = async (id: string) => {
    if (
      !window.confirm(
        'Tem certeza que deseja excluir este usuário? Esta ação não pode ser desfeita.',
      )
    )
      return

    try {
      await usersService.delete(id)
      toast({ title: 'Usuário excluído com sucesso!' })
    } catch (error: any) {
      toast({
        title: 'Erro ao excluir usuário',
        description: error.message,
        variant: 'destructive',
      })
    }
  }

  const handleSaveUser = async (data: any) => {
    if (editingUser) {
      const updateData = {
        role: data.role,
        plan: data.plan,
        email: data.email,
        permissions: data.permissions,
      }
      await usersService.update(editingUser.id, updateData)
      if (data.password) {
        await usersService.updatePassword(editingUser.id, data.password, data.passwordConfirm)
      }
      toast({ title: 'Usuário atualizado com sucesso!' })
    } else {
      await usersService.create(data)
      toast({ title: 'Usuário criado com sucesso!' })
    }
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-accent tracking-tight">Painel Administrativo</h1>
          <p className="text-muted-foreground mt-1">
            Gerencie os acessos, planos e perfis do seu sistema.
          </p>
        </div>
        <Button onClick={handleCreate} className="shadow-sm">
          <Plus className="w-4 h-4 mr-2" />
          Novo Usuário
        </Button>
      </div>

      <Tabs defaultValue="users" className="space-y-6">
        <TabsList>
          <TabsTrigger value="users">Usuários</TabsTrigger>
          <TabsTrigger value="profiles">Perfis de Acesso</TabsTrigger>
        </TabsList>

        <TabsContent value="users" className="mt-0">
          <div className="bg-white rounded-xl shadow-sm border border-border overflow-hidden">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-muted/50">
                  <TableRow>
                    <TableHead>Usuário</TableHead>
                    <TableHead>E-mail</TableHead>
                    <TableHead>Nível de Acesso</TableHead>
                    <TableHead>Plano</TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                        Carregando usuários...
                      </TableCell>
                    </TableRow>
                  ) : users.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                        Nenhum usuário encontrado.
                      </TableCell>
                    </TableRow>
                  ) : (
                    users.map((user) => (
                      <TableRow key={user.id} className="hover:bg-muted/30 transition-colors">
                        <TableCell className="font-medium">
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                              {user.role === 'admin' ? (
                                <ShieldCheck className="w-4 h-4" />
                              ) : (
                                <User className="w-4 h-4" />
                              )}
                            </div>
                            <span className="truncate max-w-[150px]">
                              {user.email.split('@')[0]}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="text-muted-foreground">{user.email}</TableCell>
                        <TableCell>
                          <Badge
                            variant={user.role === 'admin' ? 'default' : 'secondary'}
                            className="capitalize"
                          >
                            {user.role === 'admin' ? 'Administrador' : 'Mentorado'}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className="capitalize text-primary border-primary/20 bg-primary/5"
                          >
                            {user.plan || 'Básico'}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => abrirPermissoes(user)}
                              title="Permissões granulares"
                              aria-label={`Permissões de ${user.email}`}
                            >
                              <ShieldCheck className="w-4 h-4 text-emerald-600" />
                            </Button>
                            <Button variant="ghost" size="icon" onClick={() => handleEdit(user)}>
                              <Edit2 className="w-4 h-4 text-accent" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleDelete(user.id)}
                              className="hover:bg-destructive/10 hover:text-destructive"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="profiles" className="mt-0">
          <AccessProfilesManager />
        </TabsContent>
      </Tabs>

      <UserDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        user={editingUser}
        onSave={handleSaveUser}
      />

      <DialogPermissoesUsuario
        open={dialogPermissoesOpen}
        onOpenChange={setDialogPermissoesOpen}
        usuario={permissoesAlvo}
        permissoesIniciais={permissoesIniciais}
        funisIniciais={funisIniciais}
        atualizadoPor={usuarioLogado?.email || ''}
        onSalvo={fetchUsers}
      />
    </div>
  )
}
