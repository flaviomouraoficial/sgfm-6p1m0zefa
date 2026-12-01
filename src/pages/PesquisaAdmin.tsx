import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import PainelResultados from '@/components/pesquisa/PainelResultados'
import ConfiguracoesPesquisa from '@/components/pesquisa/ConfiguracoesPesquisa'
import FormularioPesquisa from '@/components/pesquisa/FormularioPesquisa'

const LINK_EXEMPLO = `${typeof window !== 'undefined' ? window.location.origin : ''}/pesquisa`

export default function PesquisaPage() {
  const [params, setParams] = useSearchParams()
  const abaInicial = params.get('aba') || 'painel'
  const [aba, setAba] = useState(abaInicial)

  useEffect(() => {
    const p = params.get('aba')
    if (p && p !== aba) setAba(p)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params])

  const mudarAba = (v: string) => {
    setAba(v)
    setParams({ aba: v }, { replace: true })
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold">Pesquisa de satisfação do contratante</h1>
        <p className="text-sm text-muted-foreground">
          Avaliação de quem contratou (RH, marketing, diretoria) — nunca do participante do evento.
        </p>
      </div>

      <Tabs value={aba} onValueChange={mudarAba} className="space-y-4">
        <TabsList>
          <TabsTrigger value="painel">Painel</TabsTrigger>
          <TabsTrigger value="form">Formulário</TabsTrigger>
          <TabsTrigger value="config">Configurações</TabsTrigger>
        </TabsList>

        <TabsContent value="painel">
          <PainelResultados />
        </TabsContent>

        <TabsContent value="form">
          <Card>
            <CardContent className="pt-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-medium">Link público do formulário</p>
                  <p className="text-xs text-muted-foreground">
                    Envie este link ao contratante (abre sem login, otimizado para celular).
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigator.clipboard?.writeText(LINK_EXEMPLO)}
                >
                  Copiar link
                </Button>
              </div>
              <p className="text-xs break-all rounded bg-muted p-2">{LINK_EXEMPLO}</p>
              <p className="text-xs text-muted-foreground">
                Pré-visualização do formulário (as respostas gravadas entram no painel):
              </p>
              <FormularioPesquisa modoPrevisualizacao />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="config">
          <ConfiguracoesPesquisa />
        </TabsContent>
      </Tabs>
    </div>
  )
}
