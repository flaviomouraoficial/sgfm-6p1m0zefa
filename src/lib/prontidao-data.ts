// Dados do diagnóstico "Prontidão da Equipe" (SGFM, 2027).
// 27 perguntas Likert 1–5, divididas em 4 blocos:
// 1) Capacitação da equipe 2) "Saber fazer" vs "Querer fazer"
// 3) Sinais de prontidão/operação 4) Espelho da liderança.
// Paleta padronizada SGFM: navy #16265C e laranja #E85A2A.
export const PR_NAVY = '#16265C'
export const PR_ORANGE = '#E85A2A'
export const PR_NAVY_SUAVE = '#EAEDF6'
export const PR_NAVY_BORDA = '#C9D1E7'
export const PR_CINZA_FUNDO = '#F4F5F9'

export const PR_WHATSAPP = 'https://wa.me/5543996291060'
export const PR_WHATSAPP_LABEL = '(43) 99629-1060'

export type Dimensao = 'capacitacao' | 'saber_querer' | 'operacao' | 'lideranca'

export interface Bloco {
  id: Dimensao
  nome: string
  curto: string
  descricao: string
  perguntas: string[]
}

export const BLOCOS: Bloco[] = [
  {
    id: 'capacitacao',
    nome: 'Capacitação da Equipe',
    curto: 'Capacitação',
    descricao: 'Como a equipe aprende, é treinada e se desenvolve.',
    perguntas: [
      'A equipe recebe treinamento estruturado (com conteúdo e plano), e não apenas "aprender vendo".',
      'Novos membros da equipe têm um caminho claro de integração: o que aprender, com quem e em quanto tempo.',
      'Cada pessoa da equipe sabe exatamente quais habilidades são esperadas no seu papel.',
      'Existe alguém responsável por acompanhar o desenvolvimento da equipe (e não só cobrar resultado).',
      'Quando a equipe erra, o erro é usado para ensinar — e não apenas para punir.',
      'Os treinamentos feitos aparecem na prática: o time muda a forma de trabalhar depois deles.',
      'A equipe tem tempo protegido na rotina para aprender e se atualizar.',
    ],
  },
  {
    id: 'saber_querer',
    nome: '"Saber fazer" vs "Querer fazer"',
    curto: 'Saber × Querer',
    descricao: 'O que separa falta de habilidade de falta de disposição.',
    perguntas: [
      'Quando algo não sai como esperado, eu sei distinguir se o problema é falta de habilidade ou de disposição.',
      'A equipe domina o "saber fazer": as tarefas essenciais do dia a dia são executadas com segurança.',
      'A equipe tem disposição real: as pessoas se movem sem precisar ser cobradas a todo momento.',
      'Eu consigo identificar quem precisa aprender o quê — em vez de dar o mesmo treinamento para todos.',
      'Quando alguém não quer fazer, existe uma conversa honesta sobre motivação — e não apenas mais cobrança.',
      'As pessoas da equipe pedem ajuda quando não sabem fazer, em vez de esconder a dificuldade.',
      'Eu tenho clareza de quem na equipe está pronto para crescer e quem ainda precisa se firmar no papel atual.',
    ],
  },
  {
    id: 'operacao',
    nome: 'Sinais de prontidão e operação',
    curto: 'Operação',
    descricao: 'Sinais de que a equipe está pronta para operar com autonomia.',
    perguntas: [
      'A equipe mantém o padrão de trabalho mesmo quando eu não estou presente.',
      'As entregas acontecem nos prazos combinados, sem que eu precise correr atrás.',
      'A equipe resolve problemas do dia a dia sozinha, sem escalar tudo para a liderança.',
      'Existe um jeito combinado de trabalhar (rotinas e processos) que todos seguem.',
      'Se eu precisasse me ausentar por uma semana, a operação continuaria funcionando.',
      'A equipe se organiza sozinha para dividir o trabalho quando o volume aumenta.',
      'Os combinados e decisões da equipe ficam registrados e são consultados, e não ficam só na cabeça.',
    ],
  },
  {
    id: 'lideranca',
    nome: 'Espelho da liderança',
    curto: 'Liderança',
    descricao: 'Avaliação sincera da própria atuação como líder dessa equipe.',
    perguntas: [
      'Eu dou instruções claras e verifico se foram compreendidas, em vez de presumir que sim.',
      'Eu acompanho o desenvolvimento de cada pessoa individualmente, com conversas regulares.',
      'Eu reconheço publicamente quando alguém da equipe faz bem feito.',
      'Eu delego tarefas importantes, em vez de centralizar tudo em mim.',
      'Eu escuto a equipe antes de decidir mudanças que afetam o trabalho dela.',
      'Eu dou retorno honesto (feedback) quando algo não está bom — e cedo, não só na crise.',
      'Eu sou um exemplo da postura e do ritmo que espero da equipe.',
    ],
  },
]

export const TOTAL_PERGUNTAS = BLOCOS.reduce((acc, b) => acc + b.perguntas.length, 0) // 27

export const ESCALA_LIKERT = [
  { valor: 1, rotulo: 'Nunca é assim' },
  { valor: 2, rotulo: 'Raramente é assim' },
  { valor: 3, rotulo: 'Às vezes é assim' },
  { valor: 4, rotulo: 'Quase sempre é assim' },
  { valor: 5, rotulo: 'Sempre é assim' },
]

export const FAIXAS = [
  {
    min: 0,
    max: 39,
    classe: 'Em risco',
    cor: '#DC2626',
    texto:
      'A equipe ainda não está pronta para operar com autonomia. Os fundamentos precisam ser construídos com urgência.',
  },
  {
    min: 40,
    max: 59,
    classe: 'Em desenvolvimento',
    cor: '#EA580C',
    texto:
      'Há movimentos positivos, mas a prontidão ainda depende demais da liderança. O próximo passo é transformar esforço em método.',
  },
  {
    min: 60,
    max: 74,
    classe: 'Em transição',
    cor: '#CA8A04',
    texto:
      'A equipe caminha para a prontidão, mas há dimensões puxando o resultado para baixo. Foque nelas.',
  },
  {
    min: 75,
    max: 89,
    classe: 'Sólida',
    cor: '#16A34A',
    texto:
      'A equipe é pronta: mantém padrão, entrega e resolve o dia a dia. Agora é proteger o que funciona e elevar o nível.',
  },
  {
    min: 90,
    max: 100,
    classe: 'Excepcional',
    cor: '#15803D',
    texto:
      'A equipe opera com maturidade rara: sabe fazer, quer fazer e sustenta a operação sem depender do líder. É hora de desafiar mais.',
  },
]

export function faixaDe(nota: number) {
  return FAIXAS.find((f) => nota >= f.min && nota <= f.max) ?? FAIXAS[0]
}

/** Nota 0–100 de uma dimensão: média das notas 1–5 convertida para a escala. */
export function notaDimensao(respostas: Record<string, number>, bloco: Bloco): number {
  const notas = bloco.perguntas
    .map((_, i) => respostas[`${bloco.id}:${i}`])
    .filter((n) => typeof n === 'number')
  if (notas.length === 0) return 0
  const media = notas.reduce((a, b) => a + b, 0) / notas.length
  return Math.round(((media - 1) / 4) * 100)
}

/** Nota final 0–100: média das dimensões respondidas. */
export function notaFinal(respostas: Record<string, number>): number {
  const notas = BLOCOS.map((b) => notaDimensao(respostas, b)).filter(
    (n) => n > 0 || Object.keys(respostas).length > 0,
  )
  if (notas.length === 0) return 0
  return Math.round(notas.reduce((a, b) => a + b, 0) / notas.length)
}

export interface RespostasAbertas {
  gargalos: string
  forcas: string
  plano90: string
}

export const RESPOSTAS_ABERTAS_VAZIAS: RespostasAbertas = { gargalos: '', forcas: '', plano90: '' }

export const TEXTO_GARGALOS =
  'Quais são os 3 principais gargalos da sua equipe hoje? (o que mais trava o resultado)'
export const TEXTO_FORCAS =
  'Quais são as principais forças da sua equipe? (o que já funciona e vale proteger)'
export const TEXTO_PLANO90 =
  'Quais compromissos você assume para os próximos 90 dias? (seu plano de 90 dias)'

export const INTRO_PERGUNTAS =
  'Leia cada afirmação e indique o quanto ela descreve a realidade da sua equipe hoje. Responda com sinceridade — o resultado só é útil se for honesto.'
