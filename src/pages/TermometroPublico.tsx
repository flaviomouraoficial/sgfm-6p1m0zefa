import { useEffect, useState } from 'react'
import { useToast } from '@/hooks/use-toast'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import {
  BAND_INFO,
  BLOCKS,
  CTX_QUESTIONS,
  PREP_STATEMENTS,
  PREP_BANDS,
  PREP_TEXT_HIGH,
  WHATSAPP_LINK,
  chaveResposta,
  computeScores,
  contextComments,
  ehPreparando,
  maskPhone,
  prepBand,
  prepScore,
  segmentParagraph,
} from '@/lib/termometro-data'
import type { Scores } from '@/lib/termometro-data'
import { TL_NAVY, TL_ORANGE, TL_NAVY_SUAVE, TL_CINZA_FUNDO } from '@/lib/termometro-data'
import LogoTermometro from '@/components/LogoTermometro'
import { TermometroPrint } from '@/components/termometro/TermometroPrint'
import { baixarPdfTermometro, carregarLogoDataUrl } from '@/lib/termometro-pdf'
import pb from '@/lib/pocketbase/client'

const STORE_KEY = 'termometro-lideranca-v1'

interface EstadoLocal {
  step: number
  user: { name: string; email: string; phone: string; consent: boolean }
  ctx: Record<string, string>
  blockIndex: number
  statementIndex: number
  answers: Record<string, number>
  open: { desafio: string; decisao: string; noventa: string }
  finished: boolean
  prep: Record<string, number>
}

const ESTADO_INICIAL: EstadoLocal = {
  step: 0,
  user: { name: '', email: '', phone: '', consent: false },
  ctx: {},
  blockIndex: 0,
  statementIndex: 0,
  answers: {},
  open: { desafio: '', decisao: '', noventa: '' },
  finished: false,
  prep: {},
}

function carregarEstado(): EstadoLocal {
  try {
    const raw = localStorage.getItem(STORE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      return { ...ESTADO_INICIAL, ...parsed }
    }
  } catch {
    /* storage indisponível */
  }
  return { ...ESTADO_INICIAL }
}

const LABELS_ETAPA = [
  'Vamos começar',
  'Identificação',
  'Contexto da liderança',
  'Avaliação',
  'Perguntas abertas',
  'Seu resultado',
]

export default function TermometroPage() {
  const { toast } = useToast()
  const [estado, setEstado] = useState<EstadoLocal>(carregarEstado)
  const [enviando, setEnviando] = useState(false)
  const [erroEnvio, setErroEnvio] = useState<string | null>(null)
  const [ctxCursor, setCtxCursor] = useState(0)
  const [prepMode, setPrepMode] = useState(false)
  const [gerandoPdf, setGerandoPdf] = useState(false)

  useEffect(() => {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(estado))
    } catch {
      /* storage indisponível */
    }
  }, [estado])

  const patch = (p: Partial<EstadoLocal>) => setEstado((prev) => ({ ...prev, ...p }))

  const visualStep = Math.min(estado.step, 5)
  const pctProgresso = Math.round((visualStep / 5) * 100)
  const totalAfirmações = BLOCKS.reduce((a, b) => a + b.statements.length, 0)
  const respondidas = Object.keys(estado.answers).length

  function showStep(n: number) {
    patch({ step: n })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // ---- Identificação ----
  function validarIdentificacao(): boolean {
    const { name, email, phone, consent } = estado.user
    if (name.trim().length < 3) {
      toast({
        title: 'Nome incompleto',
        description: 'Informe seu nome completo.',
        variant: 'destructive',
      })
      return false
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) {
      toast({
        title: 'E-mail inválido',
        description: 'Informe um e-mail válido.',
        variant: 'destructive',
      })
      return false
    }
    const digitos = phone.replace(/\D/g, '')
    if (digitos.length !== 10 && digitos.length !== 11) {
      toast({
        title: 'WhatsApp inválido',
        description: 'Use 10 ou 11 dígitos, com DDD.',
        variant: 'destructive',
      })
      return false
    }
    if (!consent) {
      toast({
        title: 'Consentimento obrigatório',
        description: 'Marque o consentimento para continuar.',
        variant: 'destructive',
      })
      return false
    }
    return true
  }

  // ---- Contexto ----
  function ctxNext() {
    if (prepMode) {
      const faltando = PREP_STATEMENTS.some((_, i) => estado.prep[String(i)] === undefined)
      if (faltando) {
        toast({
          title: 'Bloco 6 incompleto',
          description: 'Responda as 10 afirmações do Bloco 6 para continuar.',
          variant: 'destructive',
        })
        return
      }
      setPrepMode(false)
      showStep(3)
      return
    }
    const q = CTX_QUESTIONS[ctxCursor]
    if (q.opts && !estado.ctx[q.id]) {
      toast({
        title: 'Resposta obrigatória',
        description: 'Escolha uma opção para continuar.',
        variant: 'destructive',
      })
      return
    }
    if (ctxCursor < CTX_QUESTIONS.length - 1) {
      setCtxCursor(ctxCursor + 1)
    } else if (ehPreparando(estado.ctx)) {
      setPrepMode(true)
    } else {
      showStep(3)
    }
  }

  function ctxPrev() {
    if (prepMode) {
      setPrepMode(false)
      setCtxCursor(CTX_QUESTIONS.length - 1)
      return
    }
    if (ctxCursor > 0) setCtxCursor(ctxCursor - 1)
    else showStep(1)
  }

  // ---- Afirmações ----
  function nextStatement() {
    const block = BLOCKS[estado.blockIndex]
    const k = chaveResposta(estado.blockIndex, estado.statementIndex)
    if (estado.answers[k] === undefined) {
      toast({
        title: 'Afirmação sem nota',
        description: 'Escolha uma nota de 1 a 5 para continuar.',
        variant: 'destructive',
      })
      return
    }
    if (estado.statementIndex < block.statements.length - 1) {
      patch({ statementIndex: estado.statementIndex + 1 })
    } else if (estado.blockIndex < BLOCKS.length - 1) {
      patch({ blockIndex: estado.blockIndex + 1, statementIndex: 0 })
    } else {
      showStep(4)
      return
    }
  }

  function prevStatement() {
    if (estado.statementIndex > 0) {
      patch({ statementIndex: estado.statementIndex - 1 })
    } else if (estado.blockIndex > 0) {
      const bi = estado.blockIndex - 1
      patch({ blockIndex: bi, statementIndex: BLOCKS[bi].statements.length - 1 })
    } else {
      setCtxCursor(CTX_QUESTIONS.length - 1)
      showStep(2)
    }
  }

  // ---- Envio ----
  async function submeter() {
    if (respondidas < totalAfirmações) {
      toast({
        title: 'Avaliação incompleta',
        description: 'Responda todas as afirmações antes de ver o resultado.',
        variant: 'destructive',
      })
      return
    }
    setEnviando(true)
    setErroEnvio(null)
    const s = computeScores(estado.answers)
    const preparando = ehPreparando(estado.ctx)
    const payload = {
      nome: estado.user.name.trim(),
      email: estado.user.email.trim(),
      whatsapp: estado.user.phone,
      segmento: estado.ctx.segmento || '',
      contexto: estado.ctx,
      avaliacao: estado.answers,
      bloco6: preparando ? estado.prep : null,
      respostasAbertas: estado.open,
      pontuacaoBlocos: s.blockScores,
      pontuacaoFinal: s.overall,
      classificacao: s.band.name,
      notaBloco6: preparando ? prepScore(estado.prep) : null,
      data: new Date().toISOString(),
    }
    try {
      await pb.send('/backend/v1/termometro', { method: 'POST', body: payload })
      patch({ finished: true })
      showStep(5)
      toast({
        title: 'Diagnóstico registrado',
        description: 'Obrigado. Seu diagnóstico foi registrado com sucesso.',
      })
    } catch (err) {
      console.error('Falha ao enviar o diagnóstico:', err)
      setErroEnvio(
        'Não foi possível registrar o seu diagnóstico agora. Seus dados continuam nesta tela — tente novamente.',
      )
    } finally {
      setEnviando(false)
    }
  }

  function reiniciar() {
    setEstado({ ...ESTADO_INICIAL })
    setCtxCursor(0)
    setPrepMode(false)
    setErroEnvio(null)
    try {
      localStorage.removeItem(STORE_KEY)
    } catch {
      /* ignore */
    }
    toast({ title: 'Reiniciado', description: 'Diagnóstico reiniciado.' })
  }

  // ---- PDF ----
  async function baixarPdf() {
    if (!scores) return
    setGerandoPdf(true)
    try {
      const logoDataUrl = await carregarLogoDataUrl()
      baixarPdfTermometro({
        nome: estado.user.name.trim(),
        email: estado.user.email.trim(),
        whatsapp: estado.user.phone,
        segmento: estado.ctx.segmento || '',
        data: new Date().toISOString(),
        scores,
        preparando,
        prep: estado.prep,
        abertas: estado.open,
        ctx: estado.ctx,
        logoDataUrl,
      })
      toast({
        title: 'PDF gerado',
        description: 'O download do seu diagnóstico foi iniciado.',
      })
    } catch (err) {
      console.error('Falha ao gerar o PDF:', err)
      toast({
        title: 'Não foi possível gerar o PDF',
        description: 'Tente novamente em instantes.',
        variant: 'destructive',
      })
    } finally {
      setGerandoPdf(false)
    }
  }

  // ---- Resultado ----
  const scores: Scores | null = estado.finished ? computeScores(estado.answers) : null
  const preparando = ehPreparando(estado.ctx)

  const fortes = scores
    ? scores.items
        .filter((i) => i.score >= 4)
        .sort((a, b) => b.score - a.score)
        .slice(0, 8)
    : []
  const gaps = scores
    ? scores.items
        .filter((i) => i.score <= 2)
        .sort((a, b) => a.score - b.score)
        .slice(0, 8)
    : []

  function BulletList({
    itens,
    vazio,
    comAcao,
  }: {
    itens: { block: string; text: string; score: number; action?: string | null }[]
    vazio: string
    comAcao?: boolean
  }) {
    if (!itens.length) return <li className="text-sm text-muted-foreground">{vazio}</li>
    return (
      <>
        {itens.map((it, i) => (
          <li key={i} className="text-sm leading-relaxed">
            <strong>{it.block}: </strong>
            {it.text} (nota {it.score})
            {comAcao && it.action && (
              <div className="text-xs text-muted-foreground mt-1">
                Ação das próximas duas semanas: {it.action}
              </div>
            )}
          </li>
        ))}
      </>
    )
  }

  return (
    <div className="min-h-dvh bg-background">
      {/* Cabeçalho */}
      <header className="border-b bg-card">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <LogoTermometro size={34} />
          <span
            className="text-xs font-semibold px-2.5 py-1 rounded-full ml-auto"
            style={{ background: TL_NAVY_SUAVE, color: TL_NAVY }}
          >
            Etapa {visualStep} de 5
          </span>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-6">
        {/* Progresso */}
        <div className="mb-5">
          <div
            className="h-2 rounded-full overflow-hidden bg-muted"
            role="progressbar"
            aria-label="Progresso do diagnóstico"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={pctProgresso}
          >
            <div
              className="h-full transition-all duration-300"
              style={{ width: pctProgresso + '%', background: TL_ORANGE }}
            />
          </div>
          <div className="text-xs text-muted-foreground mt-1.5">{LABELS_ETAPA[visualStep]}</div>
        </div>

        {/* ETAPA 0 — capa */}
        {estado.step === 0 && (
          <Card>
            <CardContent className="pt-6 space-y-4">
              <div className="flex justify-center pt-2 pb-1">
                <LogoTermometro size={88} />
              </div>
              <span
                className="text-xs font-semibold px-2.5 py-1 rounded-full w-fit"
                style={{ background: TL_NAVY_SUAVE, color: TL_NAVY }}
              >
                Diagnóstico gratuito • 8 a 12 minutos
              </span>
              <h1 className="sr-only">Termômetro da Liderança</h1>
              <p className="text-muted-foreground">
                Um diagnóstico gratuito e direto sobre a prática real da sua liderança. Ele mede 5
                dimensões: Pessoas, Autoconhecimento, Processos, Recursos e Resultados.
              </p>
              <p className="text-muted-foreground">
                Ao final você recebe um PDF com a sua pontuação, o mapa de pontos fortes e os gaps a
                desenvolver.
              </p>
              <p className="text-xs text-muted-foreground">
                por Flávio. 18 anos formando líderes, empresários e gestores. Autor dos livros "O
                que faço agora que virei líder?", "Arquitetura da Liderança Contextual e Não Linear"
                e "Gestão Protensora".
              </p>
              <div className="rounded-md border px-4 py-3 text-sm bg-muted/40">
                <strong>Atenção à honestidade.</strong> Responda como a sua rotina é, não como você
                gostaria que fosse. É isso que dá valor ao resultado.
              </div>
              <div className="flex justify-end">
                <Button
                  onClick={() => showStep(1)}
                  style={{ background: TL_ORANGE }}
                  className="text-white hover:opacity-90"
                >
                  Começar o diagnóstico
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* ETAPA 1 — identificação */}
        {estado.step === 1 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-xl">Identificação</CardTitle>
              <CardDescription>
                Esses dados são usados para enviar o seu diagnóstico e orientações sobre liderança.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="fName">Nome completo</Label>
                <Input
                  id="fName"
                  type="text"
                  autoComplete="name"
                  placeholder="Ex.: Mariana Souza Lima"
                  value={estado.user.name}
                  onChange={(e) => patch({ user: { ...estado.user, name: e.target.value } })}
                />
                <div className="text-xs text-muted-foreground">
                  Como você quer que apareça no PDF.
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="fEmail">E-mail</Label>
                <Input
                  id="fEmail"
                  type="email"
                  autoComplete="email"
                  placeholder="seu@email.com.br"
                  value={estado.user.email}
                  onChange={(e) => patch({ user: { ...estado.user, email: e.target.value } })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="fPhone">WhatsApp</Label>
                <Input
                  id="fPhone"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel"
                  placeholder="(11) 98765-4321"
                  value={estado.user.phone}
                  onChange={(e) =>
                    patch({ user: { ...estado.user, phone: maskPhone(e.target.value) } })
                  }
                />
                <div className="text-xs text-muted-foreground">Com DDD. Use 10 ou 11 dígitos.</div>
              </div>
              <label className="flex items-start gap-3 rounded-lg border p-3.5 cursor-pointer hover:border-[#16265C] transition-colors">
                <Checkbox
                  id="fConsent"
                  className="mt-0.5"
                  checked={estado.user.consent}
                  onCheckedChange={(v) => patch({ user: { ...estado.user, consent: v === true } })}
                />
                <span className="text-sm">
                  Autorizo o contato pelo WhatsApp e por e-mail para receber o meu diagnóstico e
                  orientações sobre liderança.{' '}
                  <a
                    href="https://docs.adapta.org"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline"
                    style={{ color: TL_NAVY }}
                  >
                    Ver política de privacidade
                  </a>
                </span>
              </label>
              <div className="flex justify-between gap-3 pt-2">
                <Button variant="outline" onClick={() => showStep(0)}>
                  Voltar
                </Button>
                <Button
                  style={{ background: TL_NAVY }}
                  className="text-white hover:opacity-90"
                  onClick={() => {
                    if (validarIdentificacao()) showStep(2)
                  }}
                >
                  Avançar
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* ETAPA 2 — contexto / bloco 6 */}
        {estado.step === 2 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-xl">
                {prepMode
                  ? 'Bloco 6, Preparação para liderar'
                  : 'Pergunta ' + (ctxCursor + 1) + ' de ' + CTX_QUESTIONS.length}
              </CardTitle>
              <CardDescription>
                {prepMode
                  ? 'Mesma escala de 1 a 5. Este bloco mede a sua preparação, não o exercício da liderança.'
                  : CTX_QUESTIONS[ctxCursor]?.q}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {prepMode ? (
                <div className="space-y-5">
                  {PREP_STATEMENTS.map((s, i) => (
                    <div key={i}>
                      <p className="text-sm font-semibold mb-2">
                        {i + 1}. {s}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {[1, 2, 3, 4, 5].map((v) => (
                          <button
                            key={v}
                            type="button"
                            aria-label={'Nota ' + v + ' para: ' + s}
                            aria-pressed={estado.prep[String(i)] === v}
                            onClick={() => patch({ prep: { ...estado.prep, [String(i)]: v } })}
                            className={cn(
                              'min-w-[44px] h-10 rounded-md border font-bold text-sm transition-colors',
                              estado.prep[String(i)] === v
                                ? 'text-white border-[#16265C]'
                                : 'bg-card hover:border-[#16265C]',
                            )}
                            style={
                              estado.prep[String(i)] === v ? { background: TL_NAVY } : undefined
                            }
                          >
                            {v}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="space-y-2">
                  {CTX_QUESTIONS[ctxCursor]?.opts ? (
                    CTX_QUESTIONS[ctxCursor].opts!.map((opt) => (
                      <label
                        key={opt}
                        className="flex items-center gap-3 rounded-lg border p-3.5 cursor-pointer transition-colors hover:border-[#16265C] has-[:checked]:border-[#16265C] has-[:checked]:bg-[#16265C]/5"
                      >
                        <input
                          type="radio"
                          name={'ctx-' + CTX_QUESTIONS[ctxCursor].id}
                          checked={estado.ctx[CTX_QUESTIONS[ctxCursor].id] === opt}
                          onChange={() =>
                            patch({ ctx: { ...estado.ctx, [CTX_QUESTIONS[ctxCursor].id]: opt } })
                          }
                          className="w-4 h-4 accent-[#16265C]"
                        />
                        <span className="text-sm">{opt}</span>
                      </label>
                    ))
                  ) : (
                    <div className="space-y-1.5">
                      <Label htmlFor="ctxSeg">Segmento da empresa (opcional)</Label>
                      <Input
                        id="ctxSeg"
                        type="text"
                        placeholder="Ex.: Indústria de alimentos, clínica, rede de varejo"
                        value={estado.ctx.segmento || ''}
                        onChange={(e) =>
                          patch({ ctx: { ...estado.ctx, segmento: e.target.value } })
                        }
                      />
                      <div className="text-xs text-muted-foreground">
                        Pode deixar em branco se preferir.
                      </div>
                    </div>
                  )}
                </div>
              )}
              <div className="flex justify-between gap-3 pt-2">
                <Button variant="outline" onClick={ctxPrev}>
                  Voltar
                </Button>
                <Button
                  style={{ background: TL_NAVY }}
                  className="text-white hover:opacity-90"
                  onClick={ctxNext}
                >
                  {prepMode
                    ? 'Ir para a avaliação'
                    : ctxCursor === CTX_QUESTIONS.length - 1
                      ? 'Ir para a avaliação'
                      : 'Avançar'}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* ETAPA 3 — afirmações */}
        {estado.step === 3 && (
          <Card>
            <div className="flex items-start justify-between p-6 pb-0">
              <div>
                <div className="text-xs text-muted-foreground">
                  Bloco {estado.blockIndex + 1} de {BLOCKS.length}
                </div>
                <CardTitle className="text-xl mt-1">{BLOCKS[estado.blockIndex].name}</CardTitle>
              </div>
              <span
                className="text-xs font-semibold px-2.5 py-1 rounded-full"
                style={{ background: TL_NAVY_SUAVE, color: TL_NAVY }}
              >
                {
                  BLOCKS[estado.blockIndex].statements.filter(
                    (_, si) => estado.answers[chaveResposta(estado.blockIndex, si)] !== undefined,
                  ).length
                }{' '}
                de {BLOCKS[estado.blockIndex].statements.length} respondidas
              </span>
            </div>
            <CardContent className="space-y-6">
              <p className="text-muted-foreground text-sm">
                Leia a frase e diga o quanto ela descreve a sua prática no dia a dia. Escala de 1 a
                5.
              </p>
              <p className="text-base font-semibold min-h-[70px] leading-relaxed">
                {BLOCKS[estado.blockIndex].statements[estado.statementIndex]}
              </p>
              <div>
                <div
                  role="radiogroup"
                  aria-label="Nível de concordância"
                  className="grid grid-cols-5 gap-2"
                >
                  {[1, 2, 3, 4, 5].map((v) => {
                    const atual =
                      estado.answers[chaveResposta(estado.blockIndex, estado.statementIndex)]
                    return (
                      <button
                        key={v}
                        type="button"
                        role="radio"
                        aria-checked={atual === v}
                        aria-label={'Nota ' + v}
                        onClick={() =>
                          patch({
                            answers: {
                              ...estado.answers,
                              [chaveResposta(estado.blockIndex, estado.statementIndex)]: v,
                            },
                          })
                        }
                        className={cn(
                          'min-h-[52px] rounded-lg border font-bold text-base transition-colors',
                          atual === v
                            ? 'text-white border-[#16265C]'
                            : 'bg-card hover:border-[#16265C]',
                        )}
                        style={atual === v ? { background: TL_NAVY } : undefined}
                      >
                        {v}
                      </button>
                    )
                  })}
                </div>
                <div className="flex justify-between text-xs text-muted-foreground mt-1.5">
                  <span>1 discordo totalmente</span>
                  <span>5 concordo totalmente</span>
                </div>
              </div>
              <div className="flex justify-between gap-3">
                <Button variant="outline" onClick={prevStatement}>
                  Voltar
                </Button>
                <Button
                  style={{ background: TL_NAVY }}
                  className="text-white hover:opacity-90"
                  onClick={nextStatement}
                >
                  {estado.blockIndex === BLOCKS.length - 1 &&
                  estado.statementIndex === BLOCKS[BLOCKS.length - 1].statements.length - 1
                    ? 'Ir para as perguntas abertas'
                    : 'Avançar'}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* ETAPA 4 — abertas */}
        {estado.step === 4 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-xl">Perguntas abertas</CardTitle>
              <CardDescription>
                Todas são opcionais. Escreva o que for útil para você, em até 600 caracteres por
                campo.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              {(
                [
                  [
                    'desafio',
                    'Descreva em poucas linhas o seu maior desafio de liderança hoje.',
                    'Ex.: Meu time entrega, mas eu sigo apagando incêndio toda semana.',
                  ],
                  [
                    'decisao',
                    'Conte uma situação recente em que você precisou decidir algo difícil com uma pessoa do time.',
                    'Ex.: Precisei afastar um coordenador que não cumpria combinados.',
                  ],
                  [
                    'noventa',
                    'Se pudesse resolver uma única coisa na sua liderança nos próximos 90 dias, o que seria?',
                    'Ex.: Criar uma reunião semanal de acompanhamento com cada gestor.',
                  ],
                ] as const
              ).map(([campo, label, placeholder]) => (
                <div key={campo} className="space-y-1.5">
                  <Label htmlFor={'open-' + campo}>{label}</Label>
                  <Textarea
                    id={'open-' + campo}
                    rows={campo === 'noventa' ? 3 : 4}
                    maxLength={600}
                    placeholder={placeholder}
                    value={estado.open[campo]}
                    onChange={(e) => patch({ open: { ...estado.open, [campo]: e.target.value } })}
                  />
                  <div className="text-xs text-muted-foreground text-right">
                    {estado.open[campo].length} / 600
                  </div>
                </div>
              ))}
              {erroEnvio && (
                <div
                  className="rounded-md border border-destructive/40 bg-destructive/5 text-destructive text-sm px-4 py-3"
                  role="alert"
                >
                  {erroEnvio}
                  <button
                    type="button"
                    onClick={submeter}
                    className="underline font-semibold ml-2"
                    disabled={enviando}
                  >
                    Tentar novamente
                  </button>
                </div>
              )}
              <div className="flex justify-between gap-3">
                <Button variant="outline" onClick={() => showStep(3)} disabled={enviando}>
                  Voltar
                </Button>
                <Button
                  style={{ background: TL_NAVY }}
                  className="text-white hover:opacity-90"
                  onClick={submeter}
                  disabled={enviando}
                >
                  {enviando ? 'Registrando…' : 'Ver meu resultado'}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* ETAPA 5 — resultado */}
        {estado.step === 5 && scores && (
          <div className="space-y-5">
            <Card>
              <CardContent className="pt-6 space-y-4">
                <span
                  className="text-xs font-semibold px-2.5 py-1 rounded-full w-fit"
                  style={{ background: TL_NAVY_SUAVE, color: TL_NAVY }}
                >
                  Seu resultado
                </span>
                <h2 className="text-2xl font-extrabold">Diagnóstico concluído</h2>
                <p className="text-muted-foreground">
                  Diagnóstico de {estado.user.name || 'Participante'} •{' '}
                  {new Date().toLocaleDateString('pt-BR')}
                </p>
                <div
                  className="rounded-xl border p-6 text-center"
                  style={{
                    background: `linear-gradient(135deg, ${TL_NAVY_SUAVE}, rgba(22, 38, 92, 0.02))`,
                  }}
                >
                  <div className="text-xs font-bold tracking-wide text-muted-foreground">
                    PONTUAÇÃO GERAL
                  </div>
                  <div className="text-5xl font-extrabold mt-1" style={{ color: TL_NAVY }}>
                    {scores.overall}
                  </div>
                  <div className="text-xs text-muted-foreground mt-1.5">
                    de 0 a 100, calculada pela média das 5 dimensões
                  </div>
                  {/* Termômetro SVG (paleta da logo: laranja sobre azul-marinho) */}
                  <div className="flex justify-center mt-4" aria-hidden="true">
                    <svg
                      width="120"
                      height="230"
                      viewBox="0 0 120 230"
                      role="img"
                      aria-label="Termômetro com pontuação"
                    >
                      <rect
                        x="46"
                        y="10"
                        width="28"
                        height="160"
                        rx="14"
                        fill={TL_CINZA_FUNDO}
                        stroke={TL_NAVY}
                      />
                      <circle cx="60" cy="190" r="26" fill={TL_ORANGE} stroke={TL_NAVY} />
                      <rect
                        x="52"
                        y={String(190 - (scores.overall / 100) * 160)}
                        width="16"
                        height={String(190 - (190 - (scores.overall / 100) * 160))}
                        rx="8"
                        fill={TL_ORANGE}
                      />
                      <line
                        x1="30"
                        y1={String(30 + (1 - scores.overall / 100) * 160)}
                        x2="90"
                        y2={String(30 + (1 - scores.overall / 100) * 160)}
                        stroke={TL_NAVY}
                        strokeWidth="2"
                      />
                      <text x="60" y="222" textAnchor="middle" fontSize="12" fill={TL_NAVY}>
                        0 a 100
                      </text>
                    </svg>
                  </div>
                  <div className="text-lg font-bold" style={{ color: TL_NAVY }}>
                    {scores.band.name}
                  </div>
                  <p className="text-sm mt-1.5">{scores.band.text}</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base font-bold">Pontuação por bloco</CardTitle>
                <CardDescription>Cada barra mostra a média do bloco em percentual.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {scores.blockScores.map((b) => (
                  <div key={b.name}>
                    <div className="flex justify-between text-sm font-semibold mb-1.5">
                      <span>{b.name}</span>
                      <span>{b.pct}%</span>
                    </div>
                    <div className="h-2.5 rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{ width: b.pct + '%', background: TL_ORANGE }}
                      />
                    </div>
                    <div className="text-xs text-muted-foreground mt-1">
                      {b.pct >= 75
                        ? 'Prática madura neste bloco, com pontos específicos a evoluir.'
                        : b.pct >= 50
                          ? 'Acertos visíveis, com gaps claros a fechar.'
                          : 'Base ainda em construção neste bloco.'}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base font-bold">Pontos fortes</CardTitle>
                <CardDescription>
                  Afirmações com nota 4 ou 5, das maiores para as menores.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="list-disc pl-5 space-y-3">
                  <BulletList itens={fortes} vazio="Ainda não há afirmações com nota 4 ou 5." />
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base font-bold">Gaps a desenvolver</CardTitle>
                <CardDescription>
                  Afirmações com nota 1 ou 2, com uma ação para as próximas duas semanas.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="list-disc pl-5 space-y-3">
                  <BulletList
                    itens={gaps}
                    vazio="Nenhum gap com nota 1 ou 2. Continue monitorando os blocos com nota 3."
                    comAcao
                  />
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base font-bold">Leitura do seu contexto</CardTitle>
                <CardDescription>
                  Comentários sobre autonomia, formação, tempo na posição e tamanho da equipe.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="list-disc pl-5 space-y-2">
                  {contextComments(estado.ctx).map((t, i) => (
                    <li key={i} className="text-sm leading-relaxed">
                      {t}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base font-bold">Leitura do seu segmento</CardTitle>
                <CardDescription>
                  Esta leitura é qualitativa, baseada nas dores recorrentes do segmento, e não em um
                  banco de dados de comparação.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-relaxed">
                  {segmentParagraph(estado.ctx.segmento || '')}
                </p>
              </CardContent>
            </Card>

            {preparando && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base font-bold">
                    Bloco 6, Preparação para liderar
                  </CardTitle>
                  <CardDescription>
                    Este bloco mede a preparação, não o exercício da liderança. Ele não entra na
                    pontuação geral.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-sm text-muted-foreground">
                    Estas afirmações medem a preparação para assumir uma posição de liderança, e não
                    o exercício dela. Por isso a nota não se soma à pontuação geral nem recebe as
                    mesmas faixas de classificação.
                  </p>
                  {(() => {
                    const ps = prepScore(estado.prep)
                    return (
                      <div>
                        <div className="flex justify-between text-sm font-semibold mb-1.5">
                          <span>Nota de preparação</span>
                          <span>{ps}%</span>
                        </div>
                        <div className="h-2.5 rounded-full bg-muted overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{ width: ps + '%', background: TL_ORANGE }}
                          />
                        </div>
                        <div className="text-xs text-muted-foreground mt-1">
                          {prepBand(estado.prep)}
                        </div>
                      </div>
                    )
                  })()}
                  <h4 className="text-sm font-semibold">Pontos fortes</h4>
                  <ul className="list-disc pl-5 space-y-3">
                    {(() => {
                      const pv = PREP_STATEMENTS.map((t, i) => ({
                        t,
                        v: estado.prep[String(i)],
                      })).filter((x) => x.v !== undefined)
                      const st = pv.filter((x) => x.v >= 4).sort((a, b) => b.v - a.v)
                      if (!st.length)
                        return (
                          <li className="text-sm text-muted-foreground">
                            Ainda não há afirmações com nota 4 ou 5.
                          </li>
                        )
                      return st.map((x, i) => (
                        <li key={i} className="text-sm">
                          <strong>Preparação: </strong>
                          {x.t} (nota {x.v})
                        </li>
                      ))
                    })()}
                  </ul>
                  <h4 className="text-sm font-semibold">Gaps a desenvolver</h4>
                  <ul className="list-disc pl-5 space-y-3">
                    {(() => {
                      const pv = PREP_STATEMENTS.map((t, i) => ({
                        t,
                        v: estado.prep[String(i)],
                      })).filter((x) => x.v !== undefined)
                      const gp = pv.filter((x) => x.v <= 2).sort((a, b) => a.v - b.v)
                      if (!gp.length)
                        return (
                          <li className="text-sm text-muted-foreground">
                            Nenhum gap com nota 1 ou 2 neste bloco.
                          </li>
                        )
                      return gp.map((x, i) => (
                        <li key={i} className="text-sm">
                          <strong>Preparação: </strong>
                          {x.t} (nota {x.v})
                        </li>
                      ))
                    })()}
                  </ul>
                  <p className="text-sm text-muted-foreground">
                    A comparação com quem já lidera não é justa, porque mede coisas diferentes.
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Esta nota mede preparação e não exercício da liderança.
                  </p>
                </CardContent>
              </Card>
            )}

            {estado.ctx.posicao &&
              (estado.ctx.posicao.startsWith('Sim, mas') ||
                estado.ctx.posicao.startsWith('Ainda não')) && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base font-bold">
                      Liderança sem mandato formal
                    </CardTitle>
                    <CardDescription>Uma observação sobre o seu caso.</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm leading-relaxed">
                      {estado.ctx.posicao.startsWith('Ainda não')
                        ? 'Você está se preparando para liderar. A base medida é a mesma. Use as ações deste diagnóstico como treino antes de assumir o cargo.'
                        : 'Liderar sem mandato formal exige ainda mais clareza de combinados. Deixe por escrito o que foi acordado com o time e com quem decide. A base medida é a mesma.'}
                    </p>
                  </CardContent>
                </Card>
              )}

            <Card>
              <CardContent className="pt-6">
                <h3 className="text-base font-bold">Próximo passo</h3>
                <p className="text-xs text-muted-foreground mt-1">
                  Quem já tem o diagnóstico, precisa de direção sobre qual trilha seguir.
                </p>
                <div className="mt-3">
                  <a
                    href={WHATSAPP_LINK}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-9 items-center rounded-md px-4 text-sm font-medium text-white hover:opacity-90"
                    style={{ background: TL_ORANGE }}
                  >
                    Falar sobre o meu diagnóstico no WhatsApp
                  </a>
                </div>
              </CardContent>
            </Card>

            <div className="flex flex-wrap gap-2">
              <Button onClick={baixarPdf} disabled={gerandoPdf || !scores}>
                {gerandoPdf ? 'Gerando PDF…' : 'Baixar PDF'}
              </Button>
              <Button variant="outline" onClick={() => window.print()}>
                Imprimir
              </Button>
              <a
                href={WHATSAPP_LINK}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center rounded-md border px-4 text-sm font-medium hover:bg-accent"
              >
                Falar sobre o meu diagnóstico no WhatsApp
              </a>
              <Button variant="ghost" onClick={reiniciar}>
                Refazer o diagnóstico
              </Button>
            </div>

            <div className="text-xs text-muted-foreground pt-4 border-t space-y-1">
              <div>
                por Flávio. 18 anos formando líderes, empresários e gestores. Autor dos livros "O
                que faço agora que virei líder?", "Arquitetura da Liderança Contextual e Não Linear"
                e "Gestão Protensora".
              </div>
              <div>Convite: (43) 99629-1060 • https://docs.adapta.org</div>
            </div>
          </div>
        )}
      </main>

      {/* Relatório de impressão dedicado — único conteúdo visível na impressão */}
      {scores && (
        <TermometroPrint
          nome={estado.user.name.trim()}
          email={estado.user.email.trim()}
          whatsapp={estado.user.phone}
          segmento={estado.ctx.segmento || ''}
          dataISO={new Date().toISOString()}
          scores={scores}
          preparando={preparando}
          prep={estado.prep}
          abertas={estado.open}
          ctx={estado.ctx}
        />
      )}
    </div>
  )
}
