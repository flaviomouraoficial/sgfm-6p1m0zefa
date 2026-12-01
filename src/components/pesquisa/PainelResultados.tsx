import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { pesquisaService } from '@/services/pesquisaSatisfacao'
import { exportToCSV } from '@/lib/utils'
import ListaAvaliacoes from '@/components/pesquisa/ListaAvaliacoes'
import {
  alertas,
  AgregadoItem,
  agregarItens,
  comparacaoTipoEntrega,
  contagemFatores,
  distribuicaoNotas,
  estaNoAlvo,
  evolucaoTemporal,
  extrairVerbatins,
  filtrarRespostas,
  FiltroPainel,
  fmtNum,
  fmtPct_,
  indiceRecomendacao,
  ITENS_NOTA,
  origemContato,
  porProjeto,
  projetosUmRespondente,
  recomendacaoPorFator,
  resumir,
  type RegistroResposta,
} from '@/lib/pesquisa-satisfacao'

const CORES = ['#2563eb', '#16a34a', '#d97706', '#dc2626', '#7c3aed', '#0891b2', '#db2777']

const COR_POR_STATUS: Record<AgregadoItem['status'], string> = {
  ok: '#16a34a',
  morno: '#d97706',
  atencao: '#dc2626',
  'base-pequena': '#94a3b8',
}

const ROTULO_STATUS: Record<AgregadoItem['status'], string> = {
  ok: 'Bom',
  morno: 'Morno (média ≥ 8 e % 9-10 < 50%)',
  atencao: 'Atenção (média < 7)',
  'base-pequena': 'Base pequena (mais de 40% "Não se aplica")',
}

interface Metas {
  media_geral_alvo: number | null
  indice_recomendacao_alvo: number | null
  pct_9_10_alvo: number | null
}

const METAS_VAZIAS: Metas = {
  media_geral_alvo: null,
  indice_recomendacao_alvo: null,
  pct_9_10_alvo: null,
}

function CartaoIndicador({
  titulo,
  valor,
  meta,
  atingido,
}: {
  titulo: string
  valor: string
  meta?: number | null
  atingido?: boolean
}) {
  return (
    <Card>
      <CardHeader className="pb-1">
        <CardTitle className="text-xs font-medium text-muted-foreground">{titulo}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-1">
        <p className="text-2xl font-bold">{valor}</p>
        {meta !== null && meta !== undefined && (
          <p className="text-xs flex items-center gap-1">
            <span className="text-muted-foreground">
              Meta: {typeof meta === 'number' ? fmtNum(meta) : '—'}
            </span>
            {atingido === true && <Badge className="bg-green-600 text-white">Atingida</Badge>}
            {atingido === false && <Badge variant="destructive">Não atingida</Badge>}
          </p>
        )}
      </CardContent>
    </Card>
  )
}

function CardGrafico({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium">{titulo}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-64 w-full">{children}</div>
      </CardContent>
    </Card>
  )
}

function Paginacao({
  pagina,
  totalPaginas,
  aoMudar,
}: {
  pagina: number
  totalPaginas: number
  aoMudar: (p: number) => void
}) {
  if (totalPaginas <= 1) return null
  return (
    <div className="flex items-center justify-end gap-2 pt-2">
      <Button
        variant="outline"
        size="sm"
        disabled={pagina <= 1}
        onClick={() => aoMudar(pagina - 1)}
      >
        Anterior
      </Button>
      <span className="text-xs text-muted-foreground">
        Página {pagina} de {totalPaginas}
      </span>
      <Button
        variant="outline"
        size="sm"
        disabled={pagina >= totalPaginas}
        onClick={() => aoMudar(pagina + 1)}
      >
        Próxima
      </Button>
    </div>
  )
}

const TAM_PAGINA = 10

export default function PainelPesquisaSatisfacao() {
  const [respostas, setRespostas] = useState<RegistroResposta[]>([])
  const [metas, setMetas] = useState<Metas>(METAS_VAZIAS)
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState<string | null>(null)
  const [filtro, setFiltro] = useState<FiltroPainel>({ periodo: 'historico' })
  const [paginaProjetos, setPaginaProjetos] = useState(1)
  const [paginaVerbatins, setPaginaVerbatins] = useState(1)
  const [faixaVerbatim, setFaixaVerbatim] = useState<'todas' | 'promotor' | 'neutro' | 'detrator'>(
    'todas',
  )

  const carregar = useCallback(async () => {
    setCarregando(true)
    setErro(null)
    try {
      const [r, m] = await Promise.all([
        pesquisaService.listarRespostas(),
        pesquisaService.listarMetas(),
      ])
      setRespostas(r as RegistroResposta[])
      setMetas({
        media_geral_alvo: m.media_geral_alvo ?? null,
        indice_recomendacao_alvo: m.indice_recomendacao_alvo ?? null,
        pct_9_10_alvo: m.pct_9_10_alvo ?? null,
      })
    } catch (e) {
      console.error('Falha ao carregar painel de pesquisa', e)
      setErro(
        'Não foi possível carregar os resultados agora. Verifique sua conexão e clique em "Tentar novamente".',
      )
      setRespostas([])
    } finally {
      setCarregando(false)
    }
  }, [])

  useEffect(() => {
    carregar()
  }, [carregar])

  const filtradas = useMemo(() => filtrarRespostas(respostas, filtro), [respostas, filtro])
  const resumo = useMemo(() => resumir(filtradas), [filtradas])
  const itens = useMemo(() => agregarItens(filtradas), [filtradas])
  const evolucao = useMemo(() => evolucaoTemporal(filtradas), [filtradas])
  const porTipo = useMemo(() => comparacaoTipoEntrega(filtradas), [filtradas])
  const fatores = useMemo(() => contagemFatores(filtradas), [filtradas])
  const recPorFator = useMemo(() => recomendacaoPorFator(filtradas), [filtradas])
  const origens = useMemo(() => origemContato(filtradas), [filtradas])
  const projetos = useMemo(() => porProjeto(filtradas), [filtradas])
  const alertasLista = useMemo(() => alertas(filtradas), [filtradas])
  const frageis = useMemo(() => projetosUmRespondente(projetos), [projetos])

  // Exclusão: remove da lista local imediatamente (a lista e todos os agregados
  // do painel derivam de "respostas" e refletem a remoção na hora) e recarrega
  // do backend para confirmar o estado real.
  const aoExcluirAvaliacao = useCallback(
    async (id: string) => {
      setRespostas((prev) => prev.filter((r) => r.id !== id))
      try {
        await carregar()
      } catch {
        // carregar já trata e exibe o erro no painel
      }
    },
    [carregar],
  )

  const empresas = useMemo(
    () => Array.from(new Set(respostas.map((r) => r.empresa || '').filter(Boolean))).sort(),
    [respostas],
  )
  const projetosOpcoes = useMemo(
    () =>
      Array.from(
        new Map(
          respostas
            .filter((r) => r.chave_projeto)
            .map((r) => [r.chave_projeto as string, r.tema_projeto || (r.chave_projeto as string)]),
        ).entries(),
      ).sort((a, b) => a[1].localeCompare(b[1])),
    [respostas],
  )
  const tiposEntrega = useMemo(
    () => Array.from(new Set(respostas.map((r) => r.tipo_entrega || '').filter(Boolean))).sort(),
    [respostas],
  )
  const cargos = useMemo(
    () => Array.from(new Set(respostas.map((r) => r.cargo || '').filter(Boolean))).sort(),
    [respostas],
  )

  const verbatins = useMemo(() => {
    const todos = extrairVerbatins(filtradas)
    const porFaixa = todos.filter((v) => {
      if (faixaVerbatim === 'todas') return true
      if (v.notaRecomendacao === null) return false
      if (faixaVerbatim === 'promotor') return v.notaRecomendacao >= 9
      if (faixaVerbatim === 'neutro') return v.notaRecomendacao >= 7 && v.notaRecomendacao <= 8
      return v.notaRecomendacao <= 6
    })
    return porFaixa
  }, [filtradas, faixaVerbatim])

  const totalPaginasProjetos = Math.max(1, Math.ceil(projetos.length / TAM_PAGINA))
  const totalPaginasVerbatins = Math.max(1, Math.ceil(verbatins.length / TAM_PAGINA))
  const projetosPagina = projetos.slice(
    (paginaProjetos - 1) * TAM_PAGINA,
    paginaProjetos * TAM_PAGINA,
  )
  const verbatinsPagina = verbatins.slice(
    (paginaVerbatins - 1) * TAM_PAGINA,
    paginaVerbatins * TAM_PAGINA,
  )

  useEffect(() => {
    setPaginaProjetos(1)
    setPaginaVerbatins(1)
  }, [filtro, faixaVerbatim])

  const exportar = () => {
    const linhas = filtradas.map((r) => ({
      id: r.id,
      criado_em: r.criado_em || '',
      empresa: r.empresa || '',
      nome_respondente: r.nome_respondente || '',
      email: r.email || '',
      cargo: r.cargo || '',
      tipo_entrega: r.tipo_entrega || '',
      tema_projeto: r.tema_projeto || '',
      mes_ano_entrega: r.mes_ano_entrega || '',
      papel_contratacao: (r.papel_contratacao as string) || '',
      nota_recomendacao: r.nota_recomendacao ?? '',
      motivo_nota: (r.motivo_nota as string) || '',
      nota_geral: r.nota_geral ?? '',
      quer_contato: (r.quer_contato as string) || '',
      chave_projeto: r.chave_projeto || '',
      ...ITENS_NOTA.reduce(
        (acc, i) => ({ ...acc, [i.campo]: r[i.campo] ?? 'Não se aplica' }),
        {} as Record<string, string | number>,
      ),
    }))
    exportToCSV(linhas, 'pesquisa-satisfacao.csv')
  }

  const atualizarFiltro = (p: Partial<FiltroPainel>) => setFiltro((prev) => ({ ...prev, ...p }))

  if (carregando) {
    return <p className="text-sm text-muted-foreground">Carregando resultados…</p>
  }

  if (erro) {
    return (
      <Card>
        <CardContent className="py-10 text-center space-y-3">
          <p className="text-sm text-destructive">{erro}</p>
          <Button variant="outline" size="sm" onClick={carregar}>
            Tentar novamente
          </Button>
        </CardContent>
      </Card>
    )
  }

  const vazio = respostas.length === 0

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold">Painel de resultados</h2>
          <p className="text-xs text-muted-foreground">
            Médias e percentuais excluem as respostas "Não se aplica".
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={carregar} disabled={carregando}>
            Atualizar
          </Button>
          <Button size="sm" onClick={exportar} disabled={vazio}>
            Exportar CSV
          </Button>
        </div>
      </div>

      {vazio ? (
        <Card>
          <CardContent className="py-10 text-center space-y-2">
            <p className="text-sm text-muted-foreground">
              Nenhuma resposta registrada ainda. Envie o link público do formulário aos contratantes
              ({window.location.origin}/pesquisa). Os resultados aparecem aqui automaticamente.
            </p>
            <Button asChild variant="outline" size="sm">
              <Link to="/admin/pesquisa?aba=painel">Recarregar</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Filtros */}
          <Card>
            <CardContent className="pt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              <div className="space-y-1">
                <Label className="text-xs">Período</Label>
                <Select
                  value={filtro.periodo}
                  onValueChange={(v) => atualizarFiltro({ periodo: v as FiltroPainel['periodo'] })}
                >
                  <SelectTrigger aria-label="Período">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="historico">Todo o histórico</SelectItem>
                    <SelectItem value="mes">Mês</SelectItem>
                    <SelectItem value="trimestre">Trimestre</SelectItem>
                    <SelectItem value="ano">Ano</SelectItem>
                    <SelectItem value="personalizado">Personalizado</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {filtro.periodo !== 'historico' && filtro.periodo !== 'personalizado' && (
                <div className="space-y-1">
                  <Label className="text-xs">Referência</Label>
                  <Input
                    type="month"
                    aria-label="Mês de referência"
                    value={filtro.referencia || ''}
                    onChange={(e) => atualizarFiltro({ referencia: e.target.value })}
                  />
                </div>
              )}
              {filtro.periodo === 'personalizado' && (
                <>
                  <div className="space-y-1">
                    <Label className="text-xs">De</Label>
                    <Input
                      type="date"
                      aria-label="Data inicial"
                      value={filtro.de || ''}
                      onChange={(e) => atualizarFiltro({ de: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Até</Label>
                    <Input
                      type="date"
                      aria-label="Data final"
                      value={filtro.ate || ''}
                      onChange={(e) => atualizarFiltro({ ate: e.target.value })}
                    />
                  </div>
                </>
              )}
              <div className="space-y-1">
                <Label className="text-xs">Empresa</Label>
                <Select
                  value={filtro.empresa || 'todas'}
                  onValueChange={(v) => atualizarFiltro({ empresa: v === 'todas' ? undefined : v })}
                >
                  <SelectTrigger aria-label="Empresa">
                    <SelectValue placeholder="Todas" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todas">Todas</SelectItem>
                    {empresas.map((e) => (
                      <SelectItem key={e} value={e}>
                        {e}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Projeto</Label>
                <Select
                  value={filtro.projeto || 'todos'}
                  onValueChange={(v) => atualizarFiltro({ projeto: v === 'todos' ? undefined : v })}
                >
                  <SelectTrigger aria-label="Projeto">
                    <SelectValue placeholder="Todos" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todos">Todos</SelectItem>
                    {projetosOpcoes.map(([chave, nome]) => (
                      <SelectItem key={chave} value={chave}>
                        {nome}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Tipo de entrega</Label>
                <Select
                  value={filtro.tipoEntrega || 'todos'}
                  onValueChange={(v) =>
                    atualizarFiltro({ tipoEntrega: v === 'todos' ? undefined : v })
                  }
                >
                  <SelectTrigger aria-label="Tipo de entrega">
                    <SelectValue placeholder="Todos" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todos">Todos</SelectItem>
                    {tiposEntrega.map((t) => (
                      <SelectItem key={t} value={t}>
                        {t}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Cargo do respondente</Label>
                <Select
                  value={filtro.cargo || 'todos'}
                  onValueChange={(v) => atualizarFiltro({ cargo: v === 'todos' ? undefined : v })}
                >
                  <SelectTrigger aria-label="Cargo do respondente">
                    <SelectValue placeholder="Todos" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todos">Todos</SelectItem>
                    {cargos.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Lista administrativa de avaliações — permite excluir individualmente */}
          <ListaAvaliacoes respostas={respostas} aoExcluir={aoExcluirAvaliacao} />

          {/* Cartões de topo com metas */}
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-2">
            <CartaoIndicador titulo="Respostas" valor={String(resumo.totalRespostas)} />
            <CartaoIndicador titulo="Projetos" valor={String(resumo.totalProjetos)} />
            <CartaoIndicador titulo="Empresas" valor={String(resumo.totalEmpresas)} />
            <CartaoIndicador
              titulo="Média geral"
              valor={fmtNum(resumo.mediaGeral)}
              meta={metas.media_geral_alvo}
              atingido={estaNoAlvo(resumo.mediaGeral, metas.media_geral_alvo)}
            />
            <CartaoIndicador
              titulo="Índice de recomendação"
              valor={fmtNum(resumo.indiceRecomendacao)}
              meta={metas.indice_recomendacao_alvo}
              atingido={estaNoAlvo(resumo.indiceRecomendacao, metas.indice_recomendacao_alvo)}
            />
            <CartaoIndicador
              titulo="% notas 9-10"
              valor={fmtPct_(resumo.pct9a10)}
              meta={metas.pct_9_10_alvo}
              atingido={estaNoAlvo(resumo.pct9a10, metas.pct_9_10_alvo)}
            />
            <CartaoIndicador
              titulo="% com pedido de contato"
              valor={fmtPct_(resumo.pctPedidoContato)}
            />
          </div>

          {/* Gráficos */}
          <Tabs defaultValue="evolucao" className="space-y-3">
            <TabsList aria-label="Gráficos da pesquisa">
              <TabsTrigger value="evolucao">Evolução</TabsTrigger>
              <TabsTrigger value="itens">Itens</TabsTrigger>
              <TabsTrigger value="distribuicao">Distribuição</TabsTrigger>
              <TabsTrigger value="tipos">Tipos</TabsTrigger>
              <TabsTrigger value="fatores">Fatores</TabsTrigger>
              <TabsTrigger value="origens">Origens</TabsTrigger>
              <TabsTrigger value="cruzamento">Cruzamento</TabsTrigger>
            </TabsList>

            <TabsContent value="evolucao">
              <CardGrafico titulo="Média geral e índice de recomendação no tempo">
                {evolucao.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    Sem respostas no período filtrado.
                  </p>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={evolucao}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="rotulo" />
                      <YAxis yAxisId="media" domain={[0, 10]} />
                      <YAxis yAxisId="indice" domain={[-100, 100]} orientation="right" />
                      <Tooltip />
                      <Legend />
                      <Line
                        yAxisId="media"
                        type="monotone"
                        dataKey="mediaGeral"
                        name="Média geral"
                        stroke={CORES[0]}
                      />
                      <Line
                        yAxisId="indice"
                        type="monotone"
                        dataKey="indiceRecomendacao"
                        name="Índice de recomendação"
                        stroke={CORES[1]}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </CardGrafico>
            </TabsContent>

            <TabsContent value="itens">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium">Desempenho por item</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {itens.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      Sem respostas no período filtrado.
                    </p>
                  ) : (
                    <>
                      <div className="h-96 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart
                            data={[...itens].sort((a, b) => (b.media ?? -1) - (a.media ?? -1))}
                            layout="vertical"
                          >
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis type="number" domain={[0, 10]} />
                            <YAxis
                              type="category"
                              dataKey="rotulo"
                              width={180}
                              tick={{ fontSize: 11 }}
                            />
                            <Tooltip />
                            <Bar dataKey="media" name="Média" radius={[0, 4, 4, 0]}>
                              {itens
                                .slice()
                                .sort((a, b) => (b.media ?? -1) - (a.media ?? -1))
                                .map((i) => (
                                  <Cell key={i.campo} fill={COR_POR_STATUS[i.status]} />
                                ))}
                            </Bar>
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                      <div className="grid gap-1 text-xs text-muted-foreground sm:grid-cols-2 lg:grid-cols-3">
                        {[...itens]
                          .sort((a, b) => (b.media ?? -1) - (a.media ?? -1))
                          .map((i) => (
                            <span key={i.campo}>
                              {i.rotulo}: {fmtPct_(i.pct9a10)} de notas 9-10
                              {i.foraRanking && ' — fora do ranking (base pequena)'}
                            </span>
                          ))}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Cores: {ROTULO_STATUS.ok} (verde), {ROTULO_STATUS.morno} (âmbar),{' '}
                        {ROTULO_STATUS.atencao} (vermelho), {ROTULO_STATUS['base-pequena']} (cinza).
                      </p>
                    </>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="distribuicao">
              <CardGrafico titulo="Distribuição das notas gerais (0 a 10)">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={distribuicaoNotas(filtradas, 'nota_geral')}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="nota" />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="qtd" name="Respostas" fill={CORES[0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardGrafico>
            </TabsContent>

            <TabsContent value="tipos">
              <CardGrafico titulo="Média geral e índice de recomendação por tipo de entrega">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={porTipo}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="tipo" tick={{ fontSize: 11 }} />
                    <YAxis yAxisId="media" domain={[0, 10]} />
                    <YAxis yAxisId="indice" domain={[-100, 100]} orientation="right" />
                    <Tooltip />
                    <Legend />
                    <Bar yAxisId="media" dataKey="mediaGeral" name="Média geral" fill={CORES[0]} />
                    <Bar
                      yAxisId="indice"
                      dataKey="indice"
                      name="Índice de recomendação"
                      fill={CORES[1]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </CardGrafico>
            </TabsContent>

            <TabsContent value="fatores">
              <CardGrafico titulo="Fatores de decisão (contagem de citações; destaque = entre os três principais)">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={fatores} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" allowDecimals={false} />
                    <YAxis type="category" dataKey="rotulo" width={220} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="citacoes" name="Citações" fill={CORES[0]} />
                    <Bar dataKey="top3" name="Entre os 3 principais" fill={CORES[1]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardGrafico>
            </TabsContent>

            <TabsContent value="origens">
              <CardGrafico titulo="Origem do contato">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={origens}
                      dataKey="qtd"
                      nameKey="origem"
                      cx="50%"
                      cy="50%"
                      outerRadius={90}
                      label
                    >
                      {origens.map((_, i) => (
                        <Cell key={i} fill={CORES[i % CORES.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </CardGrafico>
            </TabsContent>

            <TabsContent value="cruzamento">
              <CardGrafico titulo="Média de recomendação por fator de decisão">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={recPorFator} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" domain={[0, 10]} />
                    <YAxis type="category" dataKey="rotulo" width={220} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="media" name="Média de recomendação" fill={CORES[4]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardGrafico>
            </TabsContent>
          </Tabs>

          {/* Tabela por projeto */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Resultados por projeto</CardTitle>
            </CardHeader>
            <CardContent>
              {projetos.length === 0 ? (
                <p className="text-sm text-muted-foreground">Sem respostas no período filtrado.</p>
              ) : (
                <>
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Projeto</TableHead>
                          <TableHead>Empresa</TableHead>
                          <TableHead>Período</TableHead>
                          <TableHead>Respondentes</TableHead>
                          <TableHead>Média geral</TableHead>
                          <TableHead>Índice de recomendação</TableHead>
                          <TableHead>Amplitude</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {projetosPagina.map((p) => (
                          <TableRow key={p.chave}>
                            <TableCell className="font-medium">
                              {p.projeto}
                              {p.divergencia && (
                                <Badge variant="destructive" className="ml-1">
                                  Divergência de percepção
                                </Badge>
                              )}
                              {p.possivelDuplicidade && (
                                <Badge variant="outline" className="ml-1">
                                  Possível duplicidade
                                </Badge>
                              )}
                            </TableCell>
                            <TableCell>{p.empresa}</TableCell>
                            <TableCell>{p.periodo}</TableCell>
                            <TableCell>{p.respondentes}</TableCell>
                            <TableCell>{fmtNum(p.mediaGeral)}</TableCell>
                            <TableCell>{fmtNum(p.indiceRecomendacao)}</TableCell>
                            <TableCell>{fmtNum(p.amplitude)}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                  <Paginacao
                    pagina={paginaProjetos}
                    totalPaginas={totalPaginasProjetos}
                    aoMudar={setPaginaProjetos}
                  />
                </>
              )}
            </CardContent>
          </Card>

          {/* Verbatins */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Verbatins (respostas abertas)</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="max-w-xs space-y-1">
                <Label className="text-xs">Faixa de nota</Label>
                <Select
                  value={faixaVerbatim}
                  onValueChange={(v) => setFaixaVerbatim(v as typeof faixaVerbatim)}
                >
                  <SelectTrigger aria-label="Faixa de nota dos verbatins">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todas">Todas</SelectItem>
                    <SelectItem value="promotor">9-10</SelectItem>
                    <SelectItem value="neutro">7-8</SelectItem>
                    <SelectItem value="detrator">0-6</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {verbatins.length === 0 ? (
                <p className="text-sm text-muted-foreground">Sem verbatins no recorte atual.</p>
              ) : (
                <>
                  <div className="space-y-3">
                    {verbatinsPagina.map((v) => (
                      <div key={v.id} className="rounded-md border p-3 space-y-1 text-sm">
                        <p className="font-medium">
                          {v.empresa} · {v.cargo} ·{' '}
                          {v.periodo ? new Date(v.periodo).toLocaleDateString('pt-BR') : '—'}
                          {v.notaRecomendacao !== null && (
                            <span className="ml-2 text-muted-foreground">
                              Recomendação: {v.notaRecomendacao}
                            </span>
                          )}
                        </p>
                        {v.motivoNota && <p>“{v.motivoNota}”</p>}
                        {v.funcionou && (
                          <p className="text-muted-foreground">Funcionou: {v.funcionou}</p>
                        )}
                        {v.corrigir && (
                          <p className="text-muted-foreground">Corrigir: {v.corrigir}</p>
                        )}
                        {v.mudanca && (
                          <p className="text-muted-foreground">Mudança observada: {v.mudanca}</p>
                        )}
                        {v.pesariaHoje && (
                          <p className="text-muted-foreground">Pesaria hoje: {v.pesariaHoje}</p>
                        )}
                        {v.proximoDesafio && (
                          <p className="text-muted-foreground">
                            Próximo desafio: {v.proximoDesafio}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                  <Paginacao
                    pagina={paginaVerbatins}
                    totalPaginas={totalPaginasVerbatins}
                    aoMudar={setPaginaVerbatins}
                  />
                </>
              )}
            </CardContent>
          </Card>

          {/* Alertas */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">
                Alertas (recomendação 0-6 ou nota geral abaixo de 7)
              </CardTitle>
            </CardHeader>
            <CardContent>
              {alertasLista.length === 0 ? (
                <p className="text-sm text-muted-foreground">Nenhum alerta no recorte atual.</p>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Empresa</TableHead>
                        <TableHead>Projeto</TableHead>
                        <TableHead>Respondente</TableHead>
                        <TableHead>Data</TableHead>
                        <TableHead>Dias decorridos</TableHead>
                        <TableHead>Recomendação</TableHead>
                        <TableHead>Nota geral</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {alertasLista.map((a) => (
                        <TableRow key={a.id}>
                          <TableCell>{a.empresa}</TableCell>
                          <TableCell>{a.projeto}</TableCell>
                          <TableCell>{a.nome}</TableCell>
                          <TableCell>{a.data}</TableCell>
                          <TableCell>
                            {a.diasDecorridos}{' '}
                            {a.diasDecorridos <= 2 ? '(contato em até 48 horas)' : ''}
                          </TableCell>
                          <TableCell>{a.notaRecomendacao ?? '—'}</TableCell>
                          <TableCell>{a.notaGeral ?? '—'}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Projetos frágeis */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">
                Projetos com apenas um respondente (leitura frágil)
              </CardTitle>
            </CardHeader>
            <CardContent>
              {frageis.length === 0 ? (
                <p className="text-sm text-muted-foreground">Nenhum projeto nessa condição.</p>
              ) : (
                <ul className="text-sm list-disc pl-5 space-y-1">
                  {frageis.map((f) => (
                    <li key={f.chave}>
                      {f.projeto} — {f.empresa} ({f.periodo})
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  )
}
