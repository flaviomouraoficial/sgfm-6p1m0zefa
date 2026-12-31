// Página pública do diagnóstico "Prontidão da Equipe" (rota /prontidao).
// Mesmo padrão de TermometroPublico.tsx: etapas, autosave no navegador,
// resultado 0–100 com faixas, PDF individual e CTA WhatsApp.
// Paleta: navy #16265C e laranja #E85A2A (LogoProntidao).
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
  BLOCOS,
  ESCALA_LIKERT,
  FAIXAS,
  INTRO_PERGUNTAS,
  PR_NAVY,
  PR_NAVY_SUAVE,
  PR_ORANGE,
  PR_WHATSAPP,
  PR_WHATSAPP_LABEL,
  RESPOSTAS_ABERTAS_VAZIAS,
  TEXTO_FORCAS,
  TEXTO_GARGALOS,
  TEXTO_PLANO90,
  TOTAL_PERGUNTAS,
  faixaDe,
  notaDimensao,
  notaFinal,
} from '@/lib/prontidao-data'
import type { RespostasAbertas } from '@/lib/prontidao-data'
import { prontidaoService, type ProntidaoRegistro } from '@/services/prontidao'
import { baixarPdfProntidao } from '@/lib/prontidao-pdf'
import LogoProntidao from '@/components/prontidao/LogoProntidao'

const STORE_KEY = 'prontidao-equipe-v1'

// Ação sugerida para cada gargalo, pela dimensão em que a nota foi baixa.
const ACAO_POR_DIMENSAO: Record<string, string> = {
  capacitacao:
    'Ação sugerida: monte um plano simples de capacitação — uma habilidade por mês, com responsável e verificação na prática.',
  saber_querer:
    'Ação sugerida: separe as próximas duas semanas para classificar cada pendência da equipe em "não sabe" ou "não quer" — e trate cada caso de um jeito diferente.',
  operacao:
    'Ação sugerida: escolha uma rotina crítica da operação e documente o passo a passo combinado — depois teste rodando uma semana sem você.',
  lideranca:
    'Ação sugerida: escolha UMA prática de liderança (feedback, reconhecimento ou delegação) e coloque na agenda de forma fixa nas próximas duas semanas.',
}

interface EstadoLocal {
  step: number
  user: { nome: string; email: string; whatsapp: string; empresa: string; consent: boolean }
  blocoIndex: number
  respostas: Record<string, number>
  abertas: RespostasAbertas
  finished: boolean
}

const ESTADO_INICIAL: EstadoLocal = {
  step: 0,
  user: { nome: '', email: '', whatsapp: '', empresa: '', consent: false },
  blocoIndex: 0,
  respostas: {},
  abertas: { ...RESPOSTAS_ABERTAS_VAZIAS },
  finished: false,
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

function maskPhone(v: string) {
  const d = v.replace(/\D/g, '').slice(0, 11)
  if (d.length <= 2) return d
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`
}

const LABELS_ETAPA = [
  'Vamos começar',
  'Identificação',
  'Avaliação da equipe',
  'Perguntas abertas',
  'Seu resultado',
]

export default function ProntidaoPage() {
  const { toast } = useToast()
  const [estado, setEstado] = useState<EstadoLocal>(carregarEstado)
  const [enviando, setEnviando] = useState(false)
  const [erroEnvio, setErroEnvio] = useState<string | null>(null)
  const [gerandoPdf, setGerandoPdf] = useState(false)
  const [registroSalvo, setRegistroSalvo] = useState<ProntidaoRegistro | null>(null)

  useEffect(() => {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(estado))
    } catch {
      /* storage indisponível */
    }
  }, [estado])

  const patch = (p: Partial<EstadoLocal>) => setEstado((prev) => ({ ...prev, ...p }))

  const visualStep = Math.min(estado.step, 4)
  const pctProgresso = Math.round((visualStep / 4) * 100)
  const respondidas = Object.keys(estado.respostas).length

  function showStep(n: number) {
    patch({ step: n })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function validarIdentificacao(): boolean {
    const { nome, email, whatsapp, consent } = estado.user
    if (nome.trim().length < 3) {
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
    const digitos = whatsapp.replace(/\D/g, '')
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

  function avancarBloco() {
    const bloco = BLOCOS[estado.blocoIndex]
    const faltando = bloco.perguntas.some(
      (_, i) => estado.respostas[`${bloco.id}:${i}`] === undefined,
    )
    if (faltando) {
      toast({
        title: 'Bloco incompleto',
        description: `Responda todas as ${bloco.perguntas.length} afirmações do bloco "${bloco.nome}" para continuar.`,
        variant: 'destructive',
      })
      return
    }
    if (estado.blocoIndex < BLOCOS.length - 1) {
      patch({ blocoIndex: estado.blocoIndex + 1 })
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } else {
      showStep(3)
    }
  }

  function voltarBloco() {
    if (estado.blocoIndex > 0) {
      patch({ blocoIndex: estado.blocoIndex - 1 })
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } else {
      showStep(1)
    }
  }

  async function submeter() {
    if (respondidas < TOTAL_PERGUNTAS) {
      toast({
        title: 'Avaliação incompleta',
        description: `Faltam ${TOTAL_PERGUNTAS - respondidas} afirmação(ões). Volte aos blocos e complete.`,
        variant: 'destructive',
      })
      return
    }
    setEnviando(true)
    setErroEnvio(null)
    const dimensoes: Record<string, number> = {}
    BLOCOS.forEach((b) => {
      dimensoes[b.id] = notaDimensao(estado.respostas, b)
    })
    const nota = notaFinal(estado.respostas)
    const payload = {
      nome: estado.user.nome.trim(),
      email: estado.user.email.trim(),
      whatsapp: estado.user.whatsapp,
      empresa: estado.user.empresa.trim(),
      respostas: estado.respostas,
      respostasAbertas: estado.abertas,
      pontuacaoDimensoes: dimensoes,
      pontuacaoFinal: nota,
      classificacao: faixaDe(nota).classe,
      data: new Date().toISOString(),
    }
    try {
      const registro = await prontidaoService.salvar(payload)
      setRegistroSalvo(registro)
      patch({ finished: true })
      showStep(4)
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
    setEstado({ ...ESTADO_INICIAL, abertas: { ...RESPOSTAS_ABERTAS_VAZIAS } })
    setRegistroSalvo(null)
    setErroEnvio(null)
    try {
      localStorage.removeItem(STORE_KEY)
    } catch {
      /* ignore */
    }
    toast({ title: 'Reiniciado', description: 'Diagnóstico reiniciado.' })
  }

  // ---- Resultado ----
  const nota = estado.finished ? notaFinal(estado.respostas) : 0
  const faixa = faixaDe(nota)

  const fortes = BLOCOS.flatMap((b) =>
    b.perguntas
      .map((p, i) => ({ bloco: b.curto, texto: p, nota: estado.respostas[`${b.id}:${i}`] }))
      .filter((x) => x.nota >= 4),
  )
    .sort((a, b) => b.nota - a.nota)
    .slice(0, 8)

  const gargalos = BLOCOS.flatMap((b) =>
    b.perguntas
      .map((p, i) => ({
        bloco: b.curto,
        texto: p,
        nota: estado.respostas[`${b.id}:${i}`],
        dim: b.id,
      }))
      .filter((x) => x.nota !== undefined && x.nota <= 2),
  )
    .sort((a, b) => a.nota - b.nota)
    .slice(0, 5)

  async function baixarPdf() {
    setGerandoPdf(true)
    try {
      const dimensoes: Record<string, number> = {}
      BLOCOS.forEach((b) => {
        dimensoes[b.id] = notaDimensao(estado.respostas, b)
      })
      const registro: ProntidaoRegistro =
        registroSalvo ??
        ({
          id: 'local',
          nome: estado.user.nome.trim(),
          email: estado.user.email.trim(),
          whatsapp: estado.user.whatsapp,
          empresa: estado.user.empresa.trim(),
          respostas: estado.respostas,
          respostasAbertas: estado.abertas,
          pontuacaoDimensoes: dimensoes,
          pontuacaoFinal: notaFinal(estado.respostas),
          classificacao: faixaDe(notaFinal(estado.respostas)).classe,
          data: new Date().toISOString(),
          created: new Date().toISOString(),
        } as ProntidaoRegistro)
      await baixarPdfProntidao({ registro })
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

  return (
    <div className="min-h-dvh bg-background">
      {/* Cabeçalho */}
      <header className="border-b bg-card">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <LogoProntidao size={30} />
          <span
            className="text-xs font-semibold px-2.5 py-1 rounded-full ml-auto"
            style={{ background: PR_NAVY_SUAVE, color: PR_NAVY }}
          >
            Etapa {visualStep} de 4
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
              style={{ width: pctProgresso + '%', background: PR_ORANGE }}
            />
          </div>
          <div className="text-xs text-muted-foreground mt-1.5">{LABELS_ETAPA[visualStep]}</div>
        </div>

        {/* ETAPA 0 — capa */}
        {estado.step === 0 && (
          <Card>
            <CardContent className="pt-6 space-y-4">
              <div className="flex justify-center pt-2 pb-1">
                <LogoProntidao size={64} />
              </div>
              <span
                className="text-xs font-semibold px-2.5 py-1 rounded-full w-fit"
                style={{ background: PR_NAVY_SUAVE, color: PR_NAVY }}
              >
                Diagnóstico gratuito • 10 a 15 minutos
              </span>
              <h1 className="sr-only">Prontidão da Equipe</h1>
              <p className="text-muted-foreground">
                Um diagnóstico gratuito e direto sobre a prontidão real da sua equipe. Ele mede 4
                dimensões: Capacitação, "Saber fazer" × "Querer fazer", Sinais de prontidão e
                operação, e o Espelho da liderança.
              </p>
              <p className="text-muted-foreground">
                Ao final você recebe a sua nota de 0 a 100, os pontos fortes, os gargalos com ação
                sugerida e o seu plano de 90 dias.
              </p>
              <p className="text-xs text-muted-foreground">
                por Flávio. 18 anos formando líderes, empresários e gestores. Autor dos livros "O
                que faço agora que virei líder?", "Arquitetura da Liderança Contextual e Não Linear"
                e "Gestão Protensora".
              </p>
              <div className="rounded-md border px-4 py-3 text-sm bg-muted/40">
                <strong>Atenção à honestidade.</strong> Responda como a sua equipe é hoje, não como
                você gostaria que fosse. É isso que dá valor ao resultado.
              </div>
              <div className="flex justify-end">
                <Button
                  onClick={() => showStep(1)}
                  style={{ background: PR_ORANGE }}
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
                Esses dados são usados para enviar o seu diagnóstico e orientações sobre gestão de
                equipes.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="fNome">Nome completo</Label>
                <Input
                  id="fNome"
                  type="text"
                  autoComplete="name"
                  placeholder="Ex.: Mariana Souza Lima"
                  value={estado.user.nome}
                  onChange={(e) => patch({ user: { ...estado.user, nome: e.target.value } })}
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
                <Label htmlFor="fWhats">WhatsApp</Label>
                <Input
                  id="fWhats"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel"
                  placeholder="(11) 98765-4321"
                  value={estado.user.whatsapp}
                  onChange={(e) =>
                    patch({ user: { ...estado.user, whatsapp: maskPhone(e.target.value) } })
                  }
                />
                <div className="text-xs text-muted-foreground">Com DDD. Use 10 ou 11 dígitos.</div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="fEmpresa">Empresa (opcional)</Label>
                <Input
                  id="fEmpresa"
                  type="text"
                  autoComplete="organization"
                  placeholder="Ex.: Clínica Vida, Indústria Alfa"
                  value={estado.user.empresa}
                  onChange={(e) => patch({ user: { ...estado.user, empresa: e.target.value } })}
                />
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
                  orientações sobre gestão de equipes.{' '}
                  <a
                    href="https://docs.adapta.org"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline"
                    style={{ color: PR_NAVY }}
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
                  style={{ background: PR_NAVY }}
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

        {/* ETAPA 2 — blocos de perguntas */}
        {estado.step === 2 && (
          <Card>
            <div className="flex items-start justify-between p-6 pb-0">
              <div>
                <div className="text-xs text-muted-foreground">
                  Bloco {estado.blocoIndex + 1} de {BLOCOS.length}
                </div>
                <CardTitle className="text-xl mt-1">{BLOCOS[estado.blocoIndex].nome}</CardTitle>
                <CardDescription className="mt-1">
                  {BLOCOS[estado.blocoIndex].descricao}
                </CardDescription>
              </div>
              <span
                className="text-xs font-semibold px-2.5 py-1 rounded-full shrink-0"
                style={{ background: PR_NAVY_SUAVE, color: PR_NAVY }}
              >
                {
                  BLOCOS[estado.blocoIndex].perguntas.filter(
                    (_, i) =>
                      estado.respostas[`${BLOCOS[estado.blocoIndex].id}:${i}`] !== undefined,
                  ).length
                }{' '}
                de {BLOCOS[estado.blocoIndex].perguntas.length} respondidas
              </span>
            </div>
            <CardContent className="space-y-6 pt-4">
              <p className="text-muted-foreground text-sm">{INTRO_PERGUNTAS}</p>
              <div className="space-y-5">
                {BLOCOS[estado.blocoIndex].perguntas.map((pergunta, i) => {
                  const k = `${BLOCOS[estado.blocoIndex].id}:${i}`
                  const atual = estado.respostas[k]
                  return (
                    <div key={k}>
                      <p className="text-sm font-semibold mb-2">
                        {i + 1}. {pergunta}
                      </p>
                      <div
                        role="radiogroup"
                        aria-label={'Nota para: ' + pergunta}
                        className="flex flex-wrap gap-2"
                      >
                        {ESCALA_LIKERT.map((e) => (
                          <button
                            key={e.valor}
                            type="button"
                            role="radio"
                            aria-checked={atual === e.valor}
                            aria-label={`${e.valor} — ${e.rotulo}`}
                            title={e.rotulo}
                            onClick={() =>
                              patch({ respostas: { ...estado.respostas, [k]: e.valor } })
                            }
                            className={cn(
                              'min-w-[44px] h-10 rounded-md border font-bold text-sm transition-colors',
                              atual === e.valor
                                ? 'text-white border-[#16265C]'
                                : 'bg-card hover:border-[#16265C]',
                            )}
                            style={atual === e.valor ? { background: PR_NAVY } : undefined}
                          >
                            {e.valor}
                          </button>
                        ))}
                      </div>
                    </div>
                  )
                })}
              </div>
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>1 — {ESCALA_LIKERT[0].rotulo}</span>
                <span>5 — {ESCALA_LIKERT[4].rotulo}</span>
              </div>
              <div className="flex justify-between gap-3">
                <Button variant="outline" onClick={voltarBloco}>
                  Voltar
                </Button>
                <Button
                  style={{ background: PR_NAVY }}
                  className="text-white hover:opacity-90"
                  onClick={avancarBloco}
                >
                  {estado.blocoIndex === BLOCOS.length - 1
                    ? 'Ir para as perguntas abertas'
                    : 'Próximo bloco'}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* ETAPA 3 — abertas */}
        {estado.step === 3 && (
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
                    'gargalos',
                    TEXTO_GARGALOS,
                    'Ex.: Falta de padrão, retrabalho, dependência de mim.',
                  ],
                  ['forcas', TEXTO_FORCAS, 'Ex.: Comprometimento, domínio técnico, boa vontade.'],
                  [
                    'plano90',
                    TEXTO_PLANO90,
                    'Ex.: Criar rotina semanal de acompanhamento individual.',
                  ],
                ] as const
              ).map(([campo, label, placeholder]) => (
                <div key={campo} className="space-y-1.5">
                  <Label htmlFor={'ab-' + campo}>{label}</Label>
                  <Textarea
                    id={'ab-' + campo}
                    rows={campo === 'plano90' ? 4 : 3}
                    maxLength={600}
                    placeholder={placeholder}
                    value={estado.abertas[campo]}
                    onChange={(e) =>
                      patch({ abertas: { ...estado.abertas, [campo]: e.target.value } })
                    }
                  />
                  <div className="text-xs text-muted-foreground text-right">
                    {estado.abertas[campo].length} / 600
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
                <Button variant="outline" onClick={() => showStep(2)} disabled={enviando}>
                  Voltar
                </Button>
                <Button
                  style={{ background: PR_NAVY }}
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

        {/* ETAPA 4 — resultado */}
        {estado.step === 4 && estado.finished && (
          <div className="space-y-5">
            <Card>
              <CardContent className="pt-6 space-y-4">
                <span
                  className="text-xs font-semibold px-2.5 py-1 rounded-full w-fit"
                  style={{ background: PR_NAVY_SUAVE, color: PR_NAVY }}
                >
                  Seu resultado
                </span>
                <h2 className="text-2xl font-extrabold">Diagnóstico concluído</h2>
                <p className="text-muted-foreground">
                  Diagnóstico de {estado.user.nome || 'Participante'} •{' '}
                  {new Date().toLocaleDateString('pt-BR')}
                </p>
                <div
                  className="rounded-xl border p-6 text-center"
                  style={{
                    background: `linear-gradient(135deg, ${PR_NAVY_SUAVE}, rgba(22, 38, 92, 0.02))`,
                  }}
                >
                  <div className="text-xs font-bold tracking-wide text-muted-foreground">
                    NOTA DE PRONTIDÃO
                  </div>
                  <div className="text-5xl font-extrabold mt-1" style={{ color: PR_NAVY }}>
                    {nota}
                  </div>
                  <div className="text-xs text-muted-foreground mt-1.5">
                    de 0 a 100, média das 4 dimensões
                  </div>
                  <div className="h-3 rounded-full bg-muted overflow-hidden mt-4 max-w-xs mx-auto">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: nota + '%', background: faixa.cor }}
                    />
                  </div>
                  <div className="text-lg font-bold mt-3" style={{ color: PR_NAVY }}>
                    {faixa.classe}
                  </div>
                  <p className="text-sm mt-1.5">{faixa.texto}</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base font-bold">Nota por dimensão</CardTitle>
                <CardDescription>
                  Cada barra mostra a nota da dimensão em percentual.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {BLOCOS.map((b) => {
                  const nd = notaDimensao(estado.respostas, b)
                  return (
                    <div key={b.id}>
                      <div className="flex justify-between text-sm font-semibold mb-1.5">
                        <span>{b.nome}</span>
                        <span>{nd}/100</span>
                      </div>
                      <div className="h-2.5 rounded-full bg-muted overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{ width: nd + '%', background: PR_ORANGE }}
                        />
                      </div>
                    </div>
                  )
                })}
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
                  {fortes.length ? (
                    fortes.map((f, i) => (
                      <li key={i} className="text-sm leading-relaxed">
                        <strong>{f.bloco}: </strong>
                        {f.texto} (nota {f.nota})
                      </li>
                    ))
                  ) : (
                    <li className="text-sm text-muted-foreground">
                      Ainda não há afirmações com nota 4 ou 5.
                    </li>
                  )}
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base font-bold">Gargalos com ação</CardTitle>
                <CardDescription>
                  As afirmações com nota 1 ou 2 que mais travam o resultado, com uma ação sugerida.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="list-disc pl-5 space-y-4">
                  {gargalos.length ? (
                    gargalos.map((g, i) => (
                      <li key={i} className="text-sm leading-relaxed">
                        <strong>{g.bloco}: </strong>
                        {g.texto} (nota {g.nota})
                        <div className="text-xs text-muted-foreground mt-1">
                          {ACAO_POR_DIMENSAO[g.dim]}
                        </div>
                      </li>
                    ))
                  ) : (
                    <li className="text-sm text-muted-foreground">
                      Nenhum gargalo com nota 1 ou 2. Continue monitorando as dimensões com nota 3.
                    </li>
                  )}
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base font-bold">Seu plano de 90 dias</CardTitle>
                <CardDescription>O registro que você deixou na etapa aberta.</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-relaxed whitespace-pre-line">
                  {estado.abertas.plano90 ||
                    'Você não registrou compromissos — defina-os com a sua equipe esta semana.'}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <h3 className="text-base font-bold">Próximo passo</h3>
                <p className="text-xs text-muted-foreground mt-1">
                  Quem já tem o diagnóstico, precisa de direção sobre qual trilha seguir.
                </p>
                <div className="mt-3">
                  <a
                    href={PR_WHATSAPP}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-9 items-center rounded-md px-4 text-sm font-medium text-white hover:opacity-90"
                    style={{ background: PR_ORANGE }}
                  >
                    Falar sobre o meu diagnóstico no WhatsApp
                  </a>
                </div>
              </CardContent>
            </Card>

            <div className="flex flex-wrap gap-2">
              <Button onClick={baixarPdf} disabled={gerandoPdf}>
                {gerandoPdf ? 'Gerando PDF…' : 'Baixar PDF'}
              </Button>
              <Button variant="outline" onClick={() => window.print()}>
                Imprimir
              </Button>
              <a
                href={PR_WHATSAPP}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center rounded-md border px-4 text-sm font-medium hover:bg-accent"
              >
                Falar no WhatsApp ({PR_WHATSAPP_LABEL})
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
              <div>Convite: {PR_WHATSAPP_LABEL} • https://docs.adapta.org</div>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
