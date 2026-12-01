import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import pb from '@/lib/pocketbase/client'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { fmtNum, fmtPct_, resumir, type RegistroResposta } from '@/lib/pesquisa-satisfacao'

/** Widget do painel gerencial: resumo da pesquisa de satisfação do contratante. */
export default function SatisfacaoWidget() {
  const [respostas, setRespostas] = useState<RegistroResposta[]>([])
  const [carregado, setCarregado] = useState(false)

  useEffect(() => {
    let ativo = true
    pb.collection('v1_pesquisa_respostas')
      // SEM sort: v1_pesquisa_respostas não tem autodate created/updated —
      // query com sort responde 400. Ordem por criado_em no cliente.
      .getList(1, 200, { requestKey: null })
      .then((r: { items: unknown[] }) => {
        if (ativo) {
          setRespostas(
            (r.items as RegistroResposta[]).slice().sort((a, b) => {
              const da = a.criado_em ? new Date(a.criado_em).getTime() : 0
              const db = b.criado_em ? new Date(b.criado_em).getTime() : 0
              return db - da
            }),
          )
          setCarregado(true)
        }
      })
      .catch(() => {
        if (ativo) setCarregado(true)
      })
    return () => {
      ativo = false
    }
  }, [])

  if (!carregado || respostas.length === 0) return null

  const resumo = resumir(respostas)
  const pendentes = respostas.filter(
    (r) =>
      (r['nota_recomendacao'] as number | null) !== null && (r['nota_recomendacao'] as number) <= 6,
  ).length

  return (
    <Card>
      <CardHeader className="pb-1">
        <CardTitle className="text-sm font-medium">Pesquisa de Satisfação do Contratante</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        <div className="grid grid-cols-3 gap-2 text-center">
          <div>
            <p className="text-xl font-bold">{resumo.totalRespostas}</p>
            <p className="text-xs text-muted-foreground">Respostas</p>
          </div>
          <div>
            <p className="text-xl font-bold">{fmtNum(resumo.mediaGeral)}</p>
            <p className="text-xs text-muted-foreground">Média geral</p>
          </div>
          <div>
            <p className="text-xl font-bold">{fmtPct_(resumo.indiceRecomendacao)}</p>
            <p className="text-xs text-muted-foreground">Índice de recomendação</p>
          </div>
        </div>
        {pendentes > 0 && (
          <p className="text-xs text-destructive">
            {pendentes} resposta{pendentes > 1 ? 's' : ''} com recomendação 0-6 pedem retorno
            rápido.
          </p>
        )}
        <Button asChild variant="outline" size="sm" className="w-full">
          <Link to="/admin/pesquisa-satisfacao">Abrir pesquisa de satisfação</Link>
        </Button>
      </CardContent>
    </Card>
  )
}
