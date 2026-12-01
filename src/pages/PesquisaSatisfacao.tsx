import { useEffect, useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Checkbox } from '@/components/ui/checkbox'
import { Progress } from '@/components/ui/progress'
import { pesquisaService } from '@/services/pesquisaSatisfacao'
import { chaveProjeto } from '@/lib/pesquisa-satisfacao'
import {
  HELPERS_ITEM,
  ITENS_NOTA,
  ITENS_SEM_NA,
  CARGOS,
  TIPOS_ENTREGA,
  PAPEIS_CONTRATACAO,
  FATORES_DECISAO,
  ORIGENS_CONTATO,
  OPCOES_DEPOIMENTO,
  OPCOES_CONTATO,
  type CampoItem,
  type Nota,
} from '@/lib/pesquisa-satisfacao'

interface Textos {
  titulo_abertura: string
  instrucao_etapa2: string
}

const TEXTOS_PADRAO: Textos = {
  titulo_abertura: 'Como foi sua experiência com a nossa entrega',
  instrucao_etapa2:
    'Se algum item não se aplicou ao seu projeto, marque Não se aplica. Não escolha um número por educação.',
}

const ETAPAS = [
  'Identificação',
  'Notas',
  'Recomendação',
  'Decisão de compra',
  'Abertas',
  'Continuidade',
] as const

interface FormState {
  empresa: string
  nome: string
  email: string
  cargo: string
  tipo_entrega: string
  tema_projeto: string
  mes_ano_entrega: string
  papel_contratacao: string
  notas: Record<CampoItem, Nota> // null = não se aplica
  nota_recomendacao: Nota
  motivo_nota: string
  fatores_decisao: string[]
  fator_outro_texto: string
  fator_primeiro: string
  fator_segundo: string
  fator_terceiro: string
  origem_contato: string
  o_que_pesaria_hoje: string
  aberta_funcionou: string
  aberta_corrigir: string
  aberta_mudanca_observada: string
  autorizacao_depoimento: string
  proximo_desafio: string
  quer_contato: string
  contato_preferencia: string
}

/** Texto de apoio abaixo do enunciado (ajuda a pessoa a responder sem dúvida). */
function Ajuda({ children }: { children: React.ReactNode }) {
  return <p className="text-xs text-muted-foreground leading-relaxed">{children}</p>
}

/** Indicação de como funciona a seleção da pergunta. */
function DicaSelecao({ tipo }: { tipo: 'unica' | 'multipla' }) {
  return (
    <p className="text-xs text-muted-foreground italic">
      {tipo === 'unica'
        ? 'Selecione uma opção.'
        : 'Marque todas que se aplicam — pode marcar mais de uma.'}
    </p>
  )
}

const NOTAS_VAZIAS = () =>
  Object.fromEntries(ITENS_NOTA.map((i) => [i.campo, null as Nota])) as Record<CampoItem, Nota>

const FORM_VAZIO = (): FormState => ({
  empresa: '',
  nome: '',
  email: '',
  cargo: '',
  tipo_entrega: '',
  tema_projeto: '',
  mes_ano_entrega: '',
  papel_contratacao: '',
  notas: NOTAS_VAZIAS(),
  nota_recomendacao: null,
  motivo_nota: '',
  fatores_decisao: [],
  fator_outro_texto: '',
  fator_primeiro: '',
  fator_segundo: '',
  fator_terceiro: '',
  origem_contato: '',
  o_que_pesaria_hoje: '',
  aberta_funcionou: '',
  aberta_corrigir: '',
  aberta_mudanca_observada: '',
  autorizacao_depoimento: '',
  proximo_desafio: '',
  quer_contato: '',
  contato_preferencia: '',
})

const CAMPOS_PAPEL_NA: CampoItem[] = [
  'qualidade_tecnica',
  'conhecimento_instrutor',
  'conducao_facilitador',
  'carga_horaria',
]

function NotaEscala({
  valor,
  aoMudar,
  permiteNA,
  rotuloNA = 'Não se aplica',
}: {
  valor: Nota
  aoMudar: (v: Nota) => void
  permiteNA: boolean
  rotuloNA?: string
}) {
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Nota de 0 a 10">
        {Array.from({ length: 11 }, (_, n) => n).map((n) => (
          <button
            key={n}
            type="button"
            aria-pressed={valor === n}
            aria-label={`Nota ${n}`}
            onClick={() => aoMudar(valor === n ? null : n)}
            className={
              'h-11 w-11 rounded-md border text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ' +
              (valor === n
                ? 'bg-primary text-primary-foreground border-primary'
                : 'bg-background border-input hover:bg-accent')
            }
          >
            {n}
          </button>
        ))}
      </div>
      {permiteNA && (
        <button
          type="button"
          aria-pressed={valor === null}
          onClick={() => aoMudar(null)}
          className={
            'px-3 py-1.5 rounded-md border text-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ' +
            (valor === null
              ? 'bg-muted text-foreground border-primary font-medium'
              : 'bg-background border-input text-muted-foreground hover:bg-accent')
          }
        >
          {rotuloNA}
        </button>
      )}
      {!permiteNA && valor === null && (
        <span className="text-xs text-destructive">Resposta obrigatória</span>
      )}
    </div>
  )
}

export default function PesquisaSatisfacaoForm({
  modoPrevisualizacao = false,
}: {
  modoPrevisualizacao?: boolean
}) {
  const [etapa, setEtapa] = useState(0)
  const [form, setForm] = useState<FormState>(FORM_VAZIO)
  const [textos, setTextos] = useState<Textos>(TEXTOS_PADRAO)
  const [erro, setErro] = useState<string | null>(null)
  const [gravando, setGravando] = useState(false)
  const [protocolo, setProtocolo] = useState<string | null>(null)

  useEffect(() => {
    pesquisaService
      .listarTextos()
      .then((txts) => {
        const mapa: Partial<Textos> = {}
        for (const t of txts) {
          if (t.chave === 'titulo_abertura') mapa.titulo_abertura = t.conteudo
          if (t.chave === 'instrucao_etapa2') mapa.instrucao_etapa2 = t.conteudo
        }
        setTextos((prev) => ({ ...prev, ...mapa }))
      })
      .catch(() => undefined)
    // Nota: este formulário é público — NENHUMA consulta a clientes/empresas do
    // CRM acontece aqui (não expor a base para quem responde). Campos de
    // qualificação são texto livre, sem sugestões.
  }, [])

  // condicionais
  useEffect(() => {
    if (form.papel_contratacao === 'Recebi a entrega mas não participei da contratação') {
      setForm((prev) => {
        if (prev.notas.qualidade_tecnica !== null) return prev
        const novas = { ...prev.notas }
        for (const c of CAMPOS_PAPEL_NA) novas[c] = null
        return { ...prev, notas: novas }
      })
    }
  }, [form.papel_contratacao])

  useEffect(() => {
    if (form.tipo_entrega === 'Palestra') {
      setForm((prev) => {
        if (prev.notas.material_apoio !== undefined && prev.notas.material_apoio !== 0) return prev
        return { ...prev, notas: { ...prev.notas, material_apoio: null } }
      })
    }
  }, [form.tipo_entrega])

  const itensEtapa2 = useMemo(() => {
    const papelLimite =
      form.papel_contratacao === 'Recebi a entrega mas não participei da contratação'
    return ITENS_NOTA.map((i) => ({
      ...i,
      permiteNA: !ITENS_SEM_NA.includes(i.campo),
      sugeridoNA: papelLimite && CAMPOS_PAPEL_NA.includes(i.campo),
    }))
  }, [form.papel_contratacao])

  const definirNota = (campo: CampoItem, valor: Nota) =>
    setForm((prev) => ({ ...prev, notas: { ...prev.notas, [campo]: valor } }))

  const avancar = () => {
    setErro(null)
    if (etapa === 0) {
      const obrigatorios: [string, string][] = [
        [form.empresa.trim(), 'Empresa'],
        [form.nome.trim(), 'Seu nome'],
        [form.email.trim(), 'Seu email'],
        [form.cargo, 'Seu cargo'],
        [form.tipo_entrega, 'Tipo de entrega'],
        [form.tema_projeto.trim(), 'Nome ou tema do projeto'],
        [form.mes_ano_entrega, 'Mês e ano da entrega'],
        [form.papel_contratacao, 'Seu papel na contratação'],
      ]
      const faltando = obrigatorios.filter(([v]) => !v).map(([, rotulo]) => rotulo)
      if (faltando.length > 0) {
        setErro(`Preencha: ${faltando.join(', ')}.`)
        return
      }
      if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) {
        setErro('Email inválido.')
        return
      }
    }
    if (etapa === 1) {
      const semResposta = itensEtapa2.filter((i) => !i.permiteNA && form.notas[i.campo] === null)
      if (semResposta.length > 0) {
        setErro(
          `Responda: ${semResposta.map((i) => i.rotulo).join(', ')}. Use "Não se aplica" apenas onde oferecido.`,
        )
        return
      }
    }
    if (etapa === 2) {
      if (form.nota_recomendacao === null) {
        setErro('Responda a nota de recomendação.')
        return
      }
      if (form.motivo_nota.trim().length < 15) {
        setErro('O motivo da nota precisa de pelo menos 15 caracteres.')
        return
      }
    }
    if (etapa === 3) {
      if (form.fatores_decisao.length === 0) {
        setErro('Marque ao menos um fator que pesou na decisão.')
        return
      }
      if (form.fatores_decisao.includes('outro') && form.fator_outro_texto.trim() === '') {
        setErro('Descreva o outro motivo.')
        return
      }
      if (!form.fator_primeiro) {
        setErro('Escolha o fator mais decisivo (primeiro).')
        return
      }
    }
    setEtapa((e) => Math.min(e + 1, ETAPAS.length - 1))
  }

  const voltar = () => setEtapa((e) => Math.max(e - 1, 0))

  const gravar = async () => {
    setErro(null)
    if (modoPrevisualizacao) {
      setProtocolo('PRÉ-VISUALIZAÇÃO')
      return
    }
    setGravando(true)
    try {
      const payload: Record<string, unknown> = {
        empresa: form.empresa.trim(),
        nome_respondente: form.nome.trim(),
        email: form.email.trim(),
        cargo: form.cargo,
        tipo_entrega: form.tipo_entrega,
        tema_projeto: form.tema_projeto.trim(),
        mes_ano_entrega: form.mes_ano_entrega,
        chave_projeto: chaveProjeto(form.empresa, form.tema_projeto, form.mes_ano_entrega),
        papel_contratacao: form.papel_contratacao,
        nota_recomendacao: form.nota_recomendacao,
        motivo_nota: form.motivo_nota.trim(),
        fatores_decisao: form.fatores_decisao,
        fator_outro_texto: form.fator_outro_texto.trim(),
        fator_primeiro: form.fator_primeiro,
        fator_segundo: form.fator_segundo,
        fator_terceiro: form.fator_terceiro,
        origem_contato: form.origem_contato,
        o_que_pesaria_hoje: form.o_que_pesaria_hoje.trim().slice(0, 300),
        aberta_funcionou: form.aberta_funcionou.trim(),
        aberta_corrigir: form.aberta_corrigir.trim(),
        aberta_mudanca_observada: form.aberta_mudanca_observada.trim(),
        autorizacao_depoimento: form.autorizacao_depoimento,
        proximo_desafio: form.proximo_desafio.trim(),
        quer_contato: form.quer_contato,
        contato_preferencia: form.quer_contato === 'Sim' ? form.contato_preferencia.trim() : '',
      }
      for (const i of ITENS_NOTA) {
        payload[i.campo] = form.notas[i.campo]
      }
      const id = await pesquisaService.gravarResposta(payload)
      setProtocolo(`PS-${id.slice(0, 8).toUpperCase()}`)
    } catch (e) {
      setErro(
        'Não foi possível enviar suas respostas. Suas respostas continuam aqui — verifique a conexão e tente de novo.',
      )
    } finally {
      setGravando(false)
    }
  }

  const progresso = ((etapa + 1) / ETAPAS.length) * 100

  if (protocolo) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-background p-4">
        <Card className="max-w-md w-full">
          <CardHeader>
            <CardTitle className="text-2xl">Obrigado pela sua avaliação</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Recebemos suas respostas. Guarde este número de protocolo:
            </p>
            <p className="text-2xl font-mono font-bold text-center py-3 border rounded-md bg-muted">
              {protocolo}
            </p>
            {modoPrevisualizacao && (
              <Button variant="outline" onClick={() => setProtocolo(null)} className="w-full">
                Voltar ao início da pré-visualização
              </Button>
            )}
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-dvh bg-background">
      <div className="max-w-2xl mx-auto px-4 py-6 space-y-5">
        {etapa === 0 && (
          <header className="space-y-2 text-center pt-4">
            <h1 className="text-2xl font-bold">{textos.titulo_abertura}</h1>
            <p className="text-sm text-muted-foreground">
              São cerca de 4 minutos. Suas respostas chegam direto para mim. É com elas que eu
              ajusto a próxima entrega.
            </p>
          </header>
        )}

        <div className="space-y-1.5">
          <Progress value={progresso} aria-label={`Etapa ${etapa + 1} de ${ETAPAS.length}`} />
          <div className="flex flex-wrap gap-1.5 text-xs">
            {ETAPAS.map((nome, i) => (
              <span
                key={nome}
                className={
                  i === etapa
                    ? 'font-semibold text-foreground'
                    : i < etapa
                      ? 'text-muted-foreground line-through'
                      : 'text-muted-foreground/60'
                }
              >
                {nome}
              </span>
            ))}
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">
              Etapa {etapa + 1} — {ETAPAS[etapa]}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            {etapa === 0 && (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="empresa">1. Empresa</Label>
                  <Input
                    id="empresa"
                    value={form.empresa}
                    onChange={(e) => setForm((p) => ({ ...p, empresa: e.target.value }))}
                    autoComplete="organization"
                  />
                  <Ajuda>
                    Escreva o nome da empresa como você costuma usar — ex.: "Contábil ABC Ltda" ou
                    apenas "ABC".
                  </Ajuda>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="nome">2. Seu nome</Label>
                  <Input
                    id="nome"
                    value={form.nome}
                    onChange={(e) => setForm((p) => ({ ...p, nome: e.target.value }))}
                    autoComplete="name"
                  />
                  <Ajuda>Nome completo ou como prefere ser chamado — ex.: "Maria Silva".</Ajuda>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="email">3. Seu email (para eventual retorno)</Label>
                  <Input
                    id="email"
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                    autoComplete="email"
                  />
                  <Ajuda>
                    Usamos só se você pedir contato ou autorizar depoimento. Ex.:
                    maria@empresa.com.br.
                  </Ajuda>
                </div>
                <div className="space-y-1.5">
                  <Label>4. Seu cargo</Label>
                  <DicaSelecao tipo="unica" />
                  <RadioGroup
                    value={form.cargo}
                    onValueChange={(v) => setForm((p) => ({ ...p, cargo: v }))}
                  >
                    {CARGOS.map((c) => (
                      <div key={c} className="flex items-center gap-2">
                        <RadioGroupItem id={`cargo-${c}`} value={c} />
                        <Label htmlFor={`cargo-${c}`} className="font-normal cursor-pointer">
                          {c}
                        </Label>
                      </div>
                    ))}
                  </RadioGroup>
                  <Ajuda>Escolha a área em que você atua. Se nenhuma couber, marque "Outro".</Ajuda>
                </div>
                <div className="space-y-1.5">
                  <Label>5. Tipo de entrega</Label>
                  <DicaSelecao tipo="unica" />
                  <RadioGroup
                    value={form.tipo_entrega}
                    onValueChange={(v) => setForm((p) => ({ ...p, tipo_entrega: v }))}
                  >
                    {TIPOS_ENTREGA.map((t) => (
                      <div key={t} className="flex items-center gap-2">
                        <RadioGroupItem id={`tipo-${t}`} value={t} />
                        <Label htmlFor={`tipo-${t}`} className="font-normal cursor-pointer">
                          {t}
                        </Label>
                      </div>
                    ))}
                  </RadioGroup>
                  <Ajuda>
                    O formato principal do que você contratou: palestra pontual, treinamento na sua
                    empresa, mentoria individual, consultoria ou conselho.
                  </Ajuda>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="tema">6. Nome ou tema do projeto</Label>
                  <Input
                    id="tema"
                    value={form.tema_projeto}
                    onChange={(e) => setForm((p) => ({ ...p, tema_projeto: e.target.value }))}
                  />
                  <Ajuda>
                    O tema central da entrega — ex.: "Liderança de alta performance" ou
                    "Planejamento financeiro 2026".
                  </Ajuda>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="mesano">7. Mês e ano da entrega</Label>
                  <Input
                    id="mesano"
                    type="month"
                    value={form.mes_ano_entrega}
                    onChange={(e) => setForm((p) => ({ ...p, mes_ano_entrega: e.target.value }))}
                  />
                  <Ajuda>Mês em que a entrega aconteceu (ou terminou) — ex.: março de 2026.</Ajuda>
                </div>
                <div className="space-y-1.5">
                  <Label>8. Seu papel na contratação</Label>
                  <DicaSelecao tipo="unica" />
                  <RadioGroup
                    value={form.papel_contratacao}
                    onValueChange={(v) => setForm((p) => ({ ...p, papel_contratacao: v }))}
                  >
                    {PAPEIS_CONTRATACAO.map((p) => (
                      <div key={p} className="flex items-center gap-2">
                        <RadioGroupItem id={`papel-${p}`} value={p} />
                        <Label htmlFor={`papel-${p}`} className="font-normal cursor-pointer">
                          {p}
                        </Label>
                      </div>
                    ))}
                  </RadioGroup>
                  <Ajuda>
                    Como você participou: decidiu a contratação, acompanhou, indicou internamente ou
                    só recebeu a entrega.
                  </Ajuda>
                </div>
              </div>
            )}

            {etapa === 1 && (
              <div className="space-y-6">
                <p className="text-sm text-muted-foreground">{textos.instrucao_etapa2}</p>
                {form.papel_contratacao ===
                  'Recebi a entrega mas não participei da contratação' && (
                  <p className="text-sm rounded-md border border-amber-500/50 bg-amber-500/10 p-3">
                    Como você não participou da contratação, os itens de conteúdo e condução já
                    vieram marcados como <strong>Não se aplica</strong>. Sinta-se livre para
                    alterar.
                  </p>
                )}
                {form.tipo_entrega === 'Palestra' && (
                  <p className="text-sm text-muted-foreground">
                    Em palestras, o item Material de apoio costuma não se aplicar.
                  </p>
                )}
                {itensEtapa2.map((item, idx) => (
                  <div key={item.campo} className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <Label htmlFor={`nota-${item.campo}`} className="text-sm font-medium">
                        {idx + 1}. {item.rotulo}
                        {item.sugeridoNA && (
                          <span className="ml-1 text-xs text-amber-600">
                            (Não se aplica por padrão)
                          </span>
                        )}
                      </Label>
                    </div>
                    <Ajuda>{HELPERS_ITEM[item.campo]}</Ajuda>
                    <NotaEscala
                      valor={form.notas[item.campo]}
                      aoMudar={(v) => definirNota(item.campo, v)}
                      permiteNA={item.permiteNA}
                    />
                  </div>
                ))}
              </div>
            )}

            {etapa === 2 && (
              <div className="space-y-5">
                <div className="space-y-2">
                  <Label>
                    1. De 0 a 10, qual a chance de você recomendar nosso trabalho para outro gestor
                    com um desafio parecido.
                  </Label>
                  <Ajuda>
                    Pense na chance de você de fato fazer a indicação. 0 a 6: não indicaria — algo
                    pesou contra. 7 a 8: indicaria, mas com ressalvas. 9 ou 10: indicaria de olhos
                    fechados. Este item não aceita "Não se aplica".
                  </Ajuda>
                  <NotaEscala
                    valor={form.nota_recomendacao}
                    aoMudar={(v) => setForm((p) => ({ ...p, nota_recomendacao: v }))}
                    permiteNA={false}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="motivo">2. Motivo da nota (obrigatório)</Label>
                  <Textarea
                    id="motivo"
                    value={form.motivo_nota}
                    onChange={(e) => setForm((p) => ({ ...p, motivo_nota: e.target.value }))}
                    rows={4}
                    placeholder="Mínimo de 15 caracteres"
                  />
                </div>
              </div>
            )}

            {etapa === 3 && (
              <div className="space-y-6">
                <div className="space-y-2">
                  <Label>
                    1. O que pesou na decisão de nos contratar. Marque tudo que se aplicou.
                  </Label>
                  <DicaSelecao tipo="multipla" />
                  <Ajuda>
                    Pense no momento em que você comparou propostas e decidiu — o que de fato pesou?
                    Depois de marcar, a pergunta seguinte pede os 3 mais decisivos em ordem.
                  </Ajuda>
                  {FATORES_DECISAO.map((f) => (
                    <div key={f.id} className="flex items-start gap-2">
                      <Checkbox
                        id={`fator-${f.id}`}
                        checked={form.fatores_decisao.includes(f.id)}
                        onCheckedChange={(checked) =>
                          setForm((p) => ({
                            ...p,
                            fatores_decisao: checked
                              ? [...p.fatores_decisao, f.id]
                              : p.fatores_decisao.filter((x) => x !== f.id),
                            fator_primeiro: p.fator_primeiro === f.id ? '' : p.fator_primeiro,
                            fator_segundo: p.fator_segundo === f.id ? '' : p.fator_segundo,
                            fator_terceiro: p.fator_terceiro === f.id ? '' : p.fator_terceiro,
                          }))
                        }
                      />
                      <Label
                        htmlFor={`fator-${f.id}`}
                        className="font-normal cursor-pointer leading-snug"
                      >
                        {f.rotulo}
                        {f.id === 'conhecimento_previo' &&
                          ' (já me conhecia por conteúdo, livro, evento ou contato anterior)'}
                        {f.id === 'indicacao_confianca' &&
                          ' (alguém de dentro ou de fora da empresa recomendou)'}
                        {f.id === 'dominio_conteudo' &&
                          ' (a segurança técnica ficou clara na conversa ou na proposta)'}
                        {f.id === 'confianca_profissional' &&
                          ' (credibilidade, seriedade e segurança que a pessoa me transmitiu)'}
                        {f.id === 'customizacao_proposta' &&
                          ' (o desenho foi feito para o contexto da sua empresa, não era pacote pronto)'}
                        {f.id === 'preco_condicoes' && ''}
                        {f.id === 'abordagem_proposta' &&
                          ' (clareza, estrutura e estética do material apresentado)'}
                        {f.id === 'reputacao_autoridade' &&
                          ' (reconhecimento de mercado, publicações, histórico)'}
                        {f.id === 'relacionamento_anterior' && ' (já trabalhamos juntos antes)'}
                        {f.id === 'exigencia_interna' &&
                          ' (veio de uma diretriz, verba ou política interna)'}
                      </Label>
                    </div>
                  ))}
                  {form.fatores_decisao.includes('outro') && (
                    <div className="space-y-1.5 pl-6">
                      <Label htmlFor="outro-motivo">Qual outro motivo?</Label>
                      <Input
                        id="outro-motivo"
                        value={form.fator_outro_texto}
                        onChange={(e) =>
                          setForm((p) => ({ ...p, fator_outro_texto: e.target.value }))
                        }
                      />
                    </div>
                  )}
                </div>

                {form.fatores_decisao.length > 0 && (
                  <div className="space-y-2">
                    <Label>
                      2. Dentre os que você marcou, quais foram os três mais decisivos, em ordem de
                      importância.
                    </Label>
                    <Ajuda>
                      Escolha na ordem: 1º = o fator que mais pesou, 2º = o segundo, 3º = o
                      terceiro. Cada posição aceita um fator diferente dos que você marcou acima.
                    </Ajuda>
                    <div className="space-y-2">
                      {(['fator_primeiro', 'fator_segundo', 'fator_terceiro'] as const).map(
                        (campo, ordem) => (
                          <div key={campo} className="space-y-1.5">
                            <Label className="text-sm text-muted-foreground">{ordem + 1}º</Label>
                            <select
                              id={campo}
                              aria-label={`${ordem + 1}º fator mais decisivo`}
                              value={form[campo]}
                              onChange={(e) => setForm((p) => ({ ...p, [campo]: e.target.value }))}
                              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                            >
                              <option value="">Selecione</option>
                              {form.fatores_decisao
                                .filter(
                                  (id) => id !== 'outro' || campo === 'fator_primeiro' || true,
                                )
                                .map((id) => {
                                  const f = FATORES_DECISAO.find((x) => x.id === id)
                                  return f ? (
                                    <option key={id} value={id}>
                                      {f.rotulo}
                                    </option>
                                  ) : null
                                })}
                            </select>
                          </div>
                        ),
                      )}
                    </div>
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label htmlFor="origem">3. Onde você nos conheceu antes de contratar</Label>
                  <DicaSelecao tipo="unica" />
                  <Ajuda>
                    O canal que trouxe o primeiro contato — ex.: alguém indicou, você viu no
                    LinkedIn ou leu um livro.
                  </Ajuda>
                  <select
                    id="origem"
                    value={form.origem_contato}
                    onChange={(e) => setForm((p) => ({ ...p, origem_contato: e.target.value }))}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    <option value="">Selecione</option>
                    {ORIGENS_CONTATO.map((o) => (
                      <option key={o} value={o}>
                        {o}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="pesaria">
                    4. Se você tivesse que contratar de novo para um desafio parecido, o que pesaria
                    mais hoje.
                  </Label>
                  <Ajuda>
                    O que faria diferença na próxima decisão — ex.: preço, disponibilidade de datas,
                    profundidade técnica ou o resultado da entrega anterior.
                  </Ajuda>
                  <Textarea
                    id="pesaria"
                    value={form.o_que_pesaria_hoje}
                    onChange={(e) => setForm((p) => ({ ...p, o_que_pesaria_hoje: e.target.value }))}
                    rows={3}
                    maxLength={300}
                  />
                  <p className="text-xs text-muted-foreground">
                    {form.o_que_pesaria_hoje.length}/300 caracteres
                  </p>
                </div>
              </div>
            )}

            {etapa === 4 && (
              <div className="space-y-5">
                <div className="space-y-1.5">
                  <Label htmlFor="funcionou">1. O que funcionou bem e precisa ser mantido</Label>
                  <Ajuda>
                    Ex.: "dinâmicas que prenderam a atenção da equipe" ou "linguagem simples para
                    quem não é da área financeira".
                  </Ajuda>
                  <Textarea
                    id="funcionou"
                    value={form.aberta_funcionou}
                    onChange={(e) => setForm((p) => ({ ...p, aberta_funcionou: e.target.value }))}
                    rows={3}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="corrigir">2. O que não funcionou e precisa ser corrigido</Label>
                  <Ajuda>
                    Crítica direta ajuda mais que crítica gentil. Ex.: "sala quente", "exemplos fora
                    da nossa realidade", "atraso no início".
                  </Ajuda>
                  <Textarea
                    id="corrigir"
                    value={form.aberta_corrigir}
                    onChange={(e) => setForm((p) => ({ ...p, aberta_corrigir: e.target.value }))}
                    rows={3}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="mudanca">
                    3. Que mudança concreta você já observa na equipe depois da entrega, e se ainda
                    não observa, o que faria diferença para observar
                  </Label>
                  <Ajuda>
                    Se ainda é cedo para ver resultado, diga o que espera ver — ex.: "controle de
                    caixa acontecendo sem cobrança" ou "reuniões com menos achismo".
                  </Ajuda>
                  <Textarea
                    id="mudanca"
                    value={form.aberta_mudanca_observada}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, aberta_mudanca_observada: e.target.value }))
                    }
                    rows={3}
                  />
                </div>
                <div className="space-y-2">
                  <Label>4. Podemos usar sua avaliação como depoimento</Label>
                  <DicaSelecao tipo="unica" />
                  <RadioGroup
                    value={form.autorizacao_depoimento}
                    onValueChange={(v) => setForm((p) => ({ ...p, autorizacao_depoimento: v }))}
                  >
                    {OPCOES_DEPOIMENTO.map((o) => (
                      <div key={o} className="flex items-center gap-2">
                        <RadioGroupItem id={`depo-${o}`} value={o} />
                        <Label htmlFor={`depo-${o}`} className="font-normal cursor-pointer">
                          {o}
                        </Label>
                      </div>
                    ))}
                  </RadioGroup>
                </div>
              </div>
            )}

            {etapa === 5 && (
              <div className="space-y-5">
                <div className="space-y-1.5">
                  <Label htmlFor="proximo">
                    1. Existe um próximo desafio em que eu possa ajudar.
                  </Label>
                  <Textarea
                    id="proximo"
                    value={form.proximo_desafio}
                    onChange={(e) => setForm((p) => ({ ...p, proximo_desafio: e.target.value }))}
                    rows={3}
                  />
                </div>
                <div className="space-y-2">
                  <Label>2. Quer que eu entre em contato</Label>
                  <DicaSelecao tipo="unica" />
                  <RadioGroup
                    value={form.quer_contato}
                    onValueChange={(v) => setForm((p) => ({ ...p, quer_contato: v }))}
                  >
                    {OPCOES_CONTATO.map((o) => (
                      <div key={o} className="flex items-center gap-2">
                        <RadioGroupItem id={`contato-${o}`} value={o} />
                        <Label htmlFor={`contato-${o}`} className="font-normal cursor-pointer">
                          {o}
                        </Label>
                      </div>
                    ))}
                  </RadioGroup>
                </div>
                {form.quer_contato === 'Sim' && (
                  <div className="space-y-1.5">
                    <Label htmlFor="preferencia">
                      Qual a melhor forma e horário para o contato
                    </Label>
                    <Ajuda>
                      Ex.: "WhatsApp, de preferência de manhã" ou "e-mail, após as 17h".
                    </Ajuda>
                    <Input
                      id="preferencia"
                      value={form.contato_preferencia}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, contato_preferencia: e.target.value }))
                      }
                    />
                  </div>
                )}
              </div>
            )}

            {erro && (
              <p
                className="text-sm text-destructive rounded-md border border-destructive/40 bg-destructive/10 p-3"
                role="alert"
              >
                {erro}
              </p>
            )}

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
              {etapa > 0 && (
                <Button variant="outline" onClick={voltar} disabled={gravando}>
                  Voltar
                </Button>
              )}
              {etapa < ETAPAS.length - 1 ? (
                <Button onClick={avancar}>Avançar</Button>
              ) : (
                <Button onClick={gravar} disabled={gravando}>
                  {gravando ? 'Enviando…' : 'Enviar avaliação'}
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
