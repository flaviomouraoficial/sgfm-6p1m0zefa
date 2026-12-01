import { useMemo, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { ExcluirAvaliacaoButton } from './ExcluirAvaliacaoButton'
import type { RegistroResposta } from '@/lib/pesquisa-satisfacao'

interface Props {
  respostas: RegistroResposta[]
  aoExcluir: (id: string) => void
}

const ROTULO_SEM_DADO = '—'

export default function ListaAvaliacoes({ respostas, aoExcluir }: Props) {
  const [busca, setBusca] = useState('')

  const filtradas = useMemo(() => {
    const q = busca.trim().toLowerCase()
    if (!q) return respostas
    return respostas.filter((r) =>
      [r.empresa, r.nome_respondente, r.tema_projeto, r.cargo]
        .map((v) => (v || '').toString().toLowerCase())
        .some((v) => v.includes(q)),
    )
  }, [respostas, busca])

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium">Avaliações registradas</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="max-w-sm space-y-1">
          <Label htmlFor="busca-avaliacoes" className="text-xs">
            Buscar avaliação
          </Label>
          <Input
            id="busca-avaliacoes"
            type="search"
            placeholder="Empresa, respondente, projeto ou cargo"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
          />
        </div>
        {respostas.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhuma avaliação registrada ainda.</p>
        ) : filtradas.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhuma avaliação corresponde à busca.</p>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Data</TableHead>
                  <TableHead>Empresa</TableHead>
                  <TableHead>Respondente</TableHead>
                  <TableHead>Projeto</TableHead>
                  <TableHead>Recomendação</TableHead>
                  <TableHead>Nota geral</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtradas.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell>
                      {r.criado_em || r.created
                        ? new Date((r.criado_em || r.created) as string).toLocaleDateString('pt-BR')
                        : ROTULO_SEM_DADO}
                    </TableCell>
                    <TableCell>{r.empresa || ROTULO_SEM_DADO}</TableCell>
                    <TableCell>{r.nome_respondente || ROTULO_SEM_DADO}</TableCell>
                    <TableCell>{r.tema_projeto || r.chave_projeto || ROTULO_SEM_DADO}</TableCell>
                    <TableCell>{r.nota_recomendacao ?? ROTULO_SEM_DADO}</TableCell>
                    <TableCell>{r.nota_geral ?? ROTULO_SEM_DADO}</TableCell>
                    <TableCell className="text-right">
                      <ExcluirAvaliacaoButton registro={r} aoExcluir={aoExcluir} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
