import { useCallback, useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { useToast } from '@/hooks/use-toast'
import {
  pesquisaService,
  TextosFormulario,
  METAS_PADRAO,
  TEXTOS_PADRAO,
} from '@/services/pesquisaSatisfacao'

const CAMPOS_TEXTO: { campo: keyof TextosFormulario; rotulo: string; multilinea?: boolean }[] = [
  { campo: 'titulo_abertura', rotulo: 'Título da abertura' },
  { campo: 'texto_abertura', rotulo: 'Texto da abertura', multilinea: true },
  { campo: 'instrucao_notas', rotulo: 'Instrução da etapa de notas', multilinea: true },
  { campo: 'titulo_etapa_identificacao', rotulo: 'Título da etapa 1 (identificação)' },
  { campo: 'titulo_etapa_notas', rotulo: 'Título da etapa 2 (notas)' },
  { campo: 'titulo_etapa_recomendacao', rotulo: 'Título da etapa 3 (recomendação)' },
  { campo: 'titulo_etapa_decisao', rotulo: 'Título da etapa 4 (decisão de compra)' },
  { campo: 'titulo_etapa_abertas', rotulo: 'Título da etapa 5 (perguntas abertas)' },
  { campo: 'titulo_etapa_continuidade', rotulo: 'Título da etapa 6 (continuidade)' },
  { campo: 'titulo_encerramento', rotulo: 'Título do encerramento' },
  { campo: 'texto_encerramento', rotulo: 'Texto do encerramento', multilinea: true },
]

const CAMPOS_META: {
  campo: 'media_geral_alvo' | 'indice_recomendacao_alvo' | 'pct_9_10_alvo'
  rotulo: string
}[] = [
  { campo: 'media_geral_alvo', rotulo: 'Média geral alvo (0 a 10)' },
  { campo: 'indice_recomendacao_alvo', rotulo: 'Índice de recomendação alvo (%)' },
  { campo: 'pct_9_10_alvo', rotulo: '% de notas 9-10 alvo' },
]

export default function ConfiguracoesPesquisa() {
  const { toast } = useToast()
  const [textos, setTextos] = useState<TextosFormulario>(TEXTOS_PADRAO)
  const [metas, setMetas] = useState<Record<string, string>>({
    media_geral_alvo: '',
    indice_recomendacao_alvo: '',
    pct_9_10_alvo: '',
  })
  const [carregando, setCarregando] = useState(true)
  const [salvando, setSalvando] = useState(false)

  const carregar = useCallback(async () => {
    setCarregando(true)
    try {
      const t = await pesquisaService.carregarTextos()
      setTextos({ ...TEXTOS_PADRAO, ...t })
      const m = await pesquisaService.carregarMetas()
      setMetas({
        media_geral_alvo: m.media_geral_alvo != null ? String(m.media_geral_alvo) : '',
        indice_recomendacao_alvo:
          m.indice_recomendacao_alvo != null ? String(m.indice_recomendacao_alvo) : '',
        pct_9_10_alvo: m.pct_9_10_alvo != null ? String(m.pct_9_10_alvo) : '',
      })
    } catch {
      toast({ title: 'Não foi possível carregar as configurações da pesquisa.' })
    } finally {
      setCarregando(false)
    }
  }, [toast])

  useEffect(() => {
    carregar()
  }, [carregar])

  const salvar = async () => {
    setSalvando(true)
    try {
      await pesquisaService.salvarTextos(textos)
      const metasNum = { ...METAS_PADRAO }
      for (const { campo } of CAMPOS_META) {
        const bruto = (metas[campo] || '').trim().replace(',', '.')
        metasNum[campo] = bruto === '' ? null : Number(bruto)
      }
      await pesquisaService.salvarMetas(metasNum)
      toast({ title: 'Configurações salvas.' })
    } catch {
      toast({ title: 'Falha ao salvar. Tente novamente.' })
    } finally {
      setSalvando(false)
    }
  }

  if (carregando) {
    return <p className="text-sm text-muted-foreground">Carregando configurações…</p>
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium">Textos do formulário</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3">
          {CAMPOS_TEXTO.map(({ campo, rotulo, multilinea }) => (
            <div key={campo} className="space-y-1">
              <Label htmlFor={`texto-${campo}`}>{rotulo}</Label>
              {multilinea ? (
                <Textarea
                  id={`texto-${campo}`}
                  value={textos[campo] || ''}
                  onChange={(e) => setTextos((prev) => ({ ...prev, [campo]: e.target.value }))}
                  rows={2}
                />
              ) : (
                <Input
                  id={`texto-${campo}`}
                  value={textos[campo] || ''}
                  onChange={(e) => setTextos((prev) => ({ ...prev, [campo]: e.target.value }))}
                />
              )}
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium">Metas de satisfação</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-3">
          {CAMPOS_META.map(({ campo, rotulo }) => (
            <div key={campo} className="space-y-1">
              <Label htmlFor={`meta-${campo}`}>{rotulo}</Label>
              <Input
                id={`meta-${campo}`}
                type="number"
                step="0.1"
                inputMode="decimal"
                value={metas[campo]}
                onChange={(e) => setMetas((prev) => ({ ...prev, [campo]: e.target.value }))}
              />
            </div>
          ))}
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button onClick={salvar} disabled={salvando}>
          {salvando ? 'Salvando…' : 'Salvar configurações'}
        </Button>
      </div>
    </div>
  )
}
