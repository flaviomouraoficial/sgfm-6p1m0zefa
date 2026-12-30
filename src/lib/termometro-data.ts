// Termômetro da Liderança — modelo de dados fiel ao anexo
// (Termômetro da Liderança-e5c11.html), portado para o SGFM.

export const TOTAL_STEPS = 5

// ---- Paleta oficial da logo (tokens visuais do módulo Termômetro) ----
// Azul-marinho: cor primária (botões, títulos, elementos ativos).
// Laranja: cor de destaque (termômetro, barras, CTAs de WhatsApp, ênfase).
export const TL_NAVY = '#16265C'
export const TL_ORANGE = '#E85A2A'
export const TL_NAVY_SUAVE = 'rgba(22, 38, 92, 0.08)'
export const TL_NAVY_BORDA = '#16265C'
export const TL_CINZA_FUNDO = '#e5e7eb'

export interface CtxQuestao {
  id: string
  q: string
  opts: string[] | null
  optional?: boolean
}

export const CTX_QUESTIONS: CtxQuestao[] = [
  {
    id: 'posicao',
    q: 'Você ocupa hoje uma posição de liderança?',
    opts: [
      'Sim, com cargo formal',
      'Sim, mas de forma informal (lidero sem cargo oficial)',
      'Ainda não lidero, estou me preparando',
      'Sou proprietário e lidero a empresa diretamente',
    ],
  },
  {
    id: 'pessoas',
    q: 'Quantas pessoas você lidera direta e indiretamente?',
    opts: ['1 a 3', '4 a 10', '11 a 30', '31 a 100', 'Mais de 100'],
  },
  {
    id: 'nivel',
    q: 'Qual é o nível de liderança?',
    opts: [
      'Supervisão',
      'Coordenação',
      'Gerência',
      'Diretoria',
      'Presidência ou CEO',
      'Sócio ou proprietário',
      'Estou me preparando para assumir',
    ],
  },
  {
    id: 'tempo',
    q: 'Há quanto tempo está nessa posição?',
    opts: ['Menos de 6 meses', 'De 6 meses a 2 anos', 'De 2 a 5 anos', 'Mais de 5 anos'],
  },
  {
    id: 'autonomia',
    q: 'Qual o seu nível de autonomia nas decisões da sua área?',
    opts: [
      'Decido sozinho na maioria das questões',
      'Decido e comunico ao meu superior',
      'Preciso de aprovação para quase tudo',
      'Não participo das decisões da minha área',
    ],
  },
  {
    id: 'capacitacao',
    q: 'Você recebeu capacitação formal para ocupar a posição de liderança?',
    opts: [
      'Sim, formação estruturada (curso, mentoria, formação de líderes)',
      'Sim, treinamentos pontuais',
      'Não, aprendi na prática',
      'Estou em formação agora',
    ],
  },
  {
    id: 'segmento',
    q: 'Qual o segmento da empresa onde você atua?',
    opts: null,
    optional: true,
  },
]

export const PREP_STATEMENTS: string[] = [
  'Já pedi ou recebi uma oportunidade de conduzir um trabalho com outras pessoas.',
  'Sei explicar o que um líder faz que é diferente de um bom técnico.',
  'Consigo organizar o trabalho de outras pessoas sem fazer por elas.',
  'Já dei uma devolutiva a alguém sobre algo que precisava melhorar.',
  'Sei ouvir uma crítica sobre o meu desempenho sem me defender na hora.',
  'Tenho alguém mais experiente a quem recorro para conversar sobre liderança.',
  'Conheço os indicadores do trabalho que eu entrego hoje.',
  'Já liderei uma situação de conflito ou de pressão e sei o que faria diferente.',
  'Tenho clareza de qual estilo de liderança eu não quero ser.',
  'Estou fazendo algo concreto para me preparar, como curso, leitura, mentoria ou assumir mais responsabilidade.',
]

export const SEGMENT_TEXTS: Record<string, string> = {
  indústria:
    'Na indústria, o ritmo de produção e o custo pesam mais do que qualquer discurso. O líder responde por metas de linha, segurança do trabalho e pela equipe de turno, que muitas vezes trabalha sem a sua presença. Na prática, o que mais conta é manter o processo estável, prevenir acidentes e garantir que a passagem de turno não perca informação.',
  agronegócio:
    'No agronegócio, a sazonalidade e a distância da sede definem boa parte das decisões. O líder precisa manter a equipe no campo engajada, com confiança em quem decide longe do trabalho. Na prática, pesa mais a capacidade de planejar antes da safra e de comunicar com clareza quando o clima ou o mercado mudam o plano.',
  varejo:
    'No varejo, a rotatividade e a pressão por meta diária exigem um líder presente no dia a dia. A equipe troca com frequência, o atendimento precisa ser o mesmo em todas as lojas e a escala cresce sem aviso. Na prática, o que mais pesa é criar rotina simples de acompanhamento e formar novos colaboradores rapidamente.',
  serviços:
    'Em serviços, o cliente está presente e o prazo costuma ser curto. A demanda varia muito de uma semana para outra, e o líder precisa equilibrar a equipe entre urgências e entregas planejadas. Na prática, o que mais pesa é a clareza de prioridades e a capacidade de renegociar prazo sem perder a confiança do cliente.',
  saúde:
    'Na saúde, a segurança do paciente vem antes de qualquer outra métrica. O líder lida com plantões, hierarquia rígida e desgaste emocional da equipe, que convive com pressão constante. Na prática, pesa mais a capacidade de sustentar a equipe, conduzir conversas difíceis com respeito e manter protocolos mesmo sob pressão.',
  educação:
    'Na educação, o líder equilibra a sala de aula, a coordenação, as famílias e uma carga considerável de burocracia. A pressão vem de vários lados ao mesmo tempo. Na prática, pesa mais a capacidade de proteger o tempo pedagógico da equipe e de comunicar com clareza com famílias e direção.',
  'construção e engenharia':
    'Na construção e engenharia, o prazo de obra e a segurança dominam as decisões do dia. O líder precisa coordenar equipes próprias e terceiros, cada um com seu ritmo e seus riscos. Na prática, pesa mais a disciplina de cronograma, a rotina de checagem de segurança e a clareza de responsabilidade entre as frentes.',
  tecnologia:
    'Em tecnologia, a mudança é rápida e o time costuma ser altamente especializado. O líder precisa dar clareza de papel, proteger o foco da equipe e manter a autonomia técnica sem perder o alinhamento com o negócio. Na prática, pesa mais a capacidade de priorizar e de dizer não a demandas que dispersam o time.',
  'logística e transporte':
    'Na logística e no transporte, a operação roda 24 horas e os indicadores de prazo e custo são acompanhados a cada hora. O líder responde por turnos, rotas e imprevistos que chegam sem aviso. Na prática, pesa mais a rotina de acompanhamento dos indicadores e a capacidade de decidir rápido com dados à mão.',
  'financeiro e seguros':
    'No financeiro e em seguros, risco e conformidade limitam o espaço para improviso, e a pressão por número é constante. O líder precisa garantir que processos sejam cumpridos sem transformar a equipe em um grupo que só conferir. Na prática, pesa mais a disciplina de controle e a capacidade de explicar decisões com clareza para quem cobra resultado.',
}

export const SEGMENT_GENERIC =
  'Em uma empresa de médio porte em crescimento, o líder costuma sentir a pressão de crescer sem perder controle. A equipe aumenta mais rápido do que os processos, e o que mais pesa na prática é criar rotina de acompanhamento e clareza de papéis. (Segmento não identificado na lista, por isso esta leitura é genérica.)'

export const PREP_BANDS = [
  { max: 39, name: 'Base inicial, comece pela prática' },
  { max: 69, name: 'Preparação em andamento' },
  { max: 100, name: 'Pronto para assumir a primeira posição' },
]

export const PREP_TEXT_HIGH =
  'Você demonstra preparação para assumir a primeira posição de liderança. Isso não significa que já lidera bem, e sim que tem repertório, consciência e intenção para começar. Use as ações abaixo para transformar essa base em prática.'

export interface BlocoDef {
  name: string
  short: string
  statements: string[]
  actions: string[]
}

export const BLOCKS: BlocoDef[] = [
  {
    name: 'Pessoas e relacionamento',
    short: 'Pessoas',
    statements: [
      'Dou devolutivas de forma constante, não apenas no momento obrigatório que a empresa exige.',
      'Quando preciso conversar sobre algo que a pessoa não fez bem, faço a conversa de frente, sem adiar nem suavizar a ponto de não dizer nada.',
      'Tenho conversas individuais periódicas com cada pessoa que lidero, com pauta e combinados.',
      'Conduzo reuniões de equipe com pauta, tempo e encaminhamentos registrados.',
      'Quando um conflito nasce dentro do time, eu chamo a conversa e conduzo até um acordo, em vez de esperar que se resolva sozinho.',
      'Consigo discordar de pessoas no mesmo nível que o meu sem me calar e sem criar desgaste na relação.',
      'Quando meu superior discorda de mim, apresento minha razão com respeito e saio com um encaminhamento claro, mesmo que seja diferente da minha vontade.',
      'As pessoas do time se sentem seguras para me contradizer, inclusive em reunião.',
      'Meu time sabe exatamente o que eu espero dele em resultado e em comportamento.',
      'Preocupo-me em desenvolver cada pessoa para que ela possa me substituir em parte das entregas.',
      'Reconheço o bom trabalho no momento em que ele acontece, não só no fim do ano.',
      'Quando alguém do time está desmotivado ou com problemas, procuro a origem antes de cobrar.',
    ],
    actions: [
      'Marque hoje dez minutos com uma pessoa do time só para uma devolutiva curta e concreta.',
      'Escolha uma conversa adiada há semanas e agende para esta semana, com pauta escrita.',
      'Monte uma agenda de um-a-um mensal com cada liderado e envie o convite hoje.',
      'Antes da próxima reunião de equipe, escreva a pauta, o tempo de cada item e o responsável.',
      'Quando surgir um conflito, convoque a conversa em até 24 horas e registre o acordo.',
      'Peça a um colega de mesmo nível uma opinião sincera sobre uma decisão sua da última semana.',
      'Prepare uma frase de uma linha com a sua razão antes da próxima reunião com seu superior.',
      'Pergunte em reunião: o que vocês veem que eu não estou enxergando neste plano?',
      'Escreva para cada pessoa do time uma frase sobre o que você espera dela neste trimestre.',
      'Escolha um liderado e defina uma tarefa que ele assuma sozinho nas próximas duas semanas.',
      'Faça um reconhecimento específico hoje, citando o que a pessoa fez e o efeito disso.',
      'Converse com uma pessoa desmotivada perguntando o que mudou nos últimos três meses.',
    ],
  },
  {
    name: 'Autoconhecimento e prontidão',
    short: 'Autoconhecimento',
    statements: [
      'Sei descrever com clareza o meu estilo de liderança e sei como ele é percebido pelo time.',
      'Conheço meus dois principais pontos fortes e meus dois principais pontos a desenvolver como líder.',
      'Percebo o efeito que o meu humor e a minha fala têm sobre o clima e o ritmo do time.',
      'Sinto-me preparado para a posição de liderança que ocupo hoje.',
      'Tenho espaços regulares de estudo e reflexão sobre liderança, como leitura, curso, mentoria ou aconselhamento.',
      'Quando sou criticado, escuto antes de me defender.',
      'Mantenho o que prometo mesmo quando o cenário muda.',
      'Separo o que é problema meu, o que é da pessoa e o que é do sistema antes de agir.',
      'Sei pedir ajuda e assumir o que não domino, em vez de fingir que sei.',
      'Conheço a minha maior dificuldade como líder e o que ando fazendo para superá-la.',
    ],
    actions: [
      'Peça a cinco pessoas do time uma palavra que descreva como você lidera.',
      'Anote os seus dois pontos fortes e os dois pontos a desenvolver e revise com um colega.',
      'Antes de uma reunião difícil, observe como o seu tom muda o clima. Anote após o encontro.',
      'Liste três situações em que você se sentiu preparado e três em que não se sentiu.',
      'Reserve quarenta minutos por semana para ler ou ouvir algo sobre liderança.',
      'Na próxima crítica recebida, repita a ideia da outra pessoa antes de responder.',
      'Revise uma promessa feita no último mês e diga às pessoas envolvidas o que mudou.',
      'Antes de agir em um problema, escreva em três colunas: meu, da pessoa, do sistema.',
      'Escolha uma tarefa que você não domina e peça ajuda a alguém com mais repertório.',
      'Escreva em uma frase a sua maior dificuldade e um hábito que você pratica para lidar com ela.',
    ],
  },
  {
    name: 'Processos e gestão',
    short: 'Processos',
    statements: [
      'Conheço os processos da minha área por dentro, na ordem em que acontecem de verdade.',
      'Sei o que a minha área entrega para as áreas clientes internas e o que recebo dos fornecedores internos.',
      'Sei explicar qual é o meu papel de gestão (planejar, distribuir, acompanhar, cobrar, corrigir), não só o papel técnico.',
      'Delegar, para mim, inclui acompanhar com prazo e padrão de qualidade combinados.',
      'Quando participo de seleção, advertência ou demissão, sei conduzir o processo dentro do que a lei e a empresa exigem.',
      'Os processos da minha área estão documentados de um jeito que qualquer pessoa treinada consegue seguir.',
      'Eu mapeio e melhoro processos, não apenas toco o dia a dia.',
      'Tenho rotina de gestão, com um ritmo semanal e mensal de acompanhamento, datas e responsáveis.',
      'Sei identificar quando um problema é de pessoa, de processo ou de estrutura, e não trato tudo como falta de esforço.',
      'Consigo dizer não para demandas que desorganizam a minha área e explicar o motivo.',
    ],
    actions: [
      'Desenhe o fluxo de um processo da sua área em papel, na ordem real, e valide com quem executa.',
      'Liste as entregas da sua área para cada cliente interno e confirme com dois deles.',
      'Escreva o seu papel de gestão em cinco verbos e compare com a sua agenda da semana.',
      'Na próxima delegação, combine por escrito o prazo e o padrão de qualidade esperado.',
      'Revise com o time e o RH o passo a passo de um processo disciplinar antes do próximo caso.',
      'Escolha o processo mais usado e escreva um roteiro de uma página que um novato consiga seguir.',
      'Escolha um gargalo da semana e proponha uma melhoria pequena com prazo de teste.',
      'Marque uma reunião semanal fixa de quarenta minutos de acompanhamento com dono e data.',
      'Para o próximo problema, pergunte: isso se repete com outra pessoa? Se sim, é processo.',
      'Na próxima demanda urgente, responda com uma contraproposta de prazo e o motivo.',
    ],
  },
  {
    name: 'Recursos',
    short: 'Recursos',
    statements: [
      'Faço planejamento de recursos (pessoas, tempo, dinheiro e ferramentas) antes de começar o trabalho.',
      'Sei quanto custa aquilo que a minha área faz e acompanho esse número.',
      'Os recursos que uso são aplicados de forma produtiva, sem retrabalho e sem desperdício evidente.',
      'Tenho autonomia para decidir sobre a alocação de recursos na minha área.',
      'Quando não tenho autonomia, sei exatamente o caminho e quem aprova o que eu preciso.',
      'Uso tecnologia e ferramentas para reduzir trabalho manual e ganhar controle.',
      'Meu tempo está aplicado no que gera resultado, e não apenas no que é urgente.',
      'Consigo planejar a demanda dos próximos 3 a 6 meses em vez de só reagir ao que aparece.',
    ],
    actions: [
      'Antes de começar a próxima entrega, liste pessoas, tempo, dinheiro e ferramentas necessários.',
      'Calcule o custo mensal da sua área com a folha e uma estimativa de despesas. Guarde o número.',
      'Mapeie uma atividade que gera retrabalho e defina uma forma de evitá-la.',
      'Escreva o que você pode decidir sozinho sobre orçamento e o que precisa de aprovação.',
      'Descubra quem aprova a compra de que você mais precisa e o prazo típico dessa aprovação.',
      'Identifique uma tarefa manual repetida e procure uma planilha ou ferramenta que a substitua.',
      'Separe na sua agenda duas horas semanais para o que não é urgente e tem impacto.',
      'Monte uma previsão de demanda para os próximos três meses com base no último ano.',
    ],
  },
  {
    name: 'Resultados',
    short: 'Resultados',
    statements: [
      'Sei quais são os indicadores da minha área e decido com número, não com impressão.',
      'Os indicadores que acompanho têm meta, frequência e responsável definidos.',
      'Os resultados do meu time saíram como o planejado nos últimos 3 meses.',
      'O time entrega dentro do prazo e do padrão de qualidade combinados.',
      'As metas da minha área estão ligadas a uma meta maior da empresa e o meu time entende essa ligação.',
      'Quando o resultado não vem, analiso a causa com dados antes de cobrar mais esforço.',
      'Consigo medir o efeito do meu papel de líder no resultado, e não só o número final da área.',
      'Os resultados são sustentáveis pelo time, e não dependem do meu esforço pessoal salvando o mês.',
      'Mantenho o cliente, interno ou externo, no centro das decisões da área.',
    ],
    actions: [
      'Liste os três indicadores que mais importam na sua área e confirme o número atual de cada um.',
      'Para cada indicador, defina uma meta, uma frequência de leitura e um nome responsável.',
      'Compare o planejado com o realizado dos últimos três meses e escreve o que mais desviou.',
      'Crie um painel simples com prazo e qualidade das entregas e revise toda sexta-feira.',
      'Explique ao time em uma frase como a meta da área ajuda a meta da empresa.',
      'Antes de cobrar mais esforço, separe a causa em dados: volume, prazo, retrabalho ou falta de insumo.',
      'Registre uma decisão sua da semana e o indicador que você esperava mover com ela.',
      'Identifique uma tarefa que só você faz e transfira para alguém com um plano de dois passos.',
      'Pergunte a um cliente interno, nesta semana, o que mais atrapalha o trabalho dele com a sua área.',
    ],
  },
]

export const BAND_INFO = [
  {
    max: 39,
    name: 'Termômetro em alerta',
    text: 'Liderança em construção. A base ainda está sendo feita e o resultado hoje depende muito do esforço pessoal.',
  },
  {
    max: 59,
    name: 'Termômetro em aquecimento',
    text: 'Liderança em desenvolvimento. Há acertos visíveis e gaps claros que ainda custam tempo e energia.',
  },
  {
    max: 79,
    name: 'Termômetro estável',
    text: 'Liderança consolidada. A prática é consistente, com pontos específicos a evoluir.',
  },
  {
    max: 100,
    name: 'Termômetro em alta',
    text: 'Liderança de referência. Prática madura, com foco em escala e formação de outros líderes.',
  },
]

export const WHATSAPP_NUMERO = '5543996291060'
export const WHATSAPP_TEXTO =
  'Olá! Fiz o Termômetro da Liderança e gostaria de falar sobre o meu diagnóstico.'
export const WHATSAPP_LINK =
  'https://wa.me/' + WHATSAPP_NUMERO + '?text=' + encodeURIComponent(WHATSAPP_TEXTO)

// ---- Cálculo ----

export function chaveResposta(bloco: number, afirmação: number): string {
  return bloco + '-' + afirmação
}

export function ehPreparando(ctx: Record<string, string>): boolean {
  return ctx.posicao === 'Ainda não lidero, estou me preparando'
}

export interface ItemAvaliado {
  bloco: string
  /** Alias histórico de `bloco` — mantido por compatibilidade. */
  block: string
  text: string
  score: number
  action?: string | null
}

export interface BlocoScore {
  name: string
  short: string
  avg: number
  pct: number
}

export interface Scores {
  blockScores: BlocoScore[]
  overall: number
  band: { name: string; text: string }
  items: ItemAvaliado[]
}

export function computeScores(answers: Record<string, number>): Scores {
  const blockScores: BlocoScore[] = BLOCKS.map((b, bi) => {
    const vals = b.statements
      .map((_, si) => answers[chaveResposta(bi, si)])
      .filter((v) => v !== undefined)
    const avg = vals.length ? vals.reduce((a, c) => a + c, 0) / vals.length : 0
    return { name: b.name, short: b.short, avg, pct: Math.round(((avg - 1) / 4) * 100) }
  })
  const overall = Math.round(
    blockScores.reduce((a, c) => a + c.pct, 0) / Math.max(1, blockScores.length),
  )
  const band = BAND_INFO.find((b) => overall <= b.max) || BAND_INFO[BAND_INFO.length - 1]
  const items: ItemAvaliado[] = []
  BLOCKS.forEach((b, bi) =>
    b.statements.forEach((s, si) => {
      const v = answers[chaveResposta(bi, si)]
      if (v !== undefined)
        items.push({ bloco: b.short, block: b.short, text: s, score: v, action: b.actions[si] })
    }),
  )
  return { blockScores, overall, band, items }
}

export function prepScore(prep: Record<string, number>): number {
  const vals = PREP_STATEMENTS.map((_, i) => prep[String(i)]).filter((v) => v !== undefined)
  const avg = vals.length ? vals.reduce((a, c) => a + c, 0) / vals.length : 0
  return Math.round(((avg - 1) / 4) * 100)
}

export function prepBand(prep: Record<string, number>): string {
  const ps = prepScore(prep)
  if (ps >= 70) return PREP_TEXT_HIGH
  const band = PREP_BANDS.find((b) => ps <= b.max)
  return band ? band.name : ''
}

export function segmentParagraph(segmento: string): string {
  const seg = (segmento || '').trim().toLowerCase()
  if (!seg) return SEGMENT_GENERIC
  const found = Object.keys(SEGMENT_TEXTS).find((k) => seg === k || seg.includes(k))
  return found ? SEGMENT_TEXTS[found] : SEGMENT_GENERIC
}

export function contextComments(ctx: Record<string, string>): string[] {
  const out: string[] = []
  if (ctx.pessoas)
    out.push(
      'Liderar ' +
        ctx.pessoas.toLowerCase() +
        ' pessoas exige rotina de acompanhamento. Sem ritmo, a equipe vira um conjunto de pedidos avulsos.',
    )
  if (
    ctx.autonomia === 'Preciso de aprovação para quase tudo' ||
    ctx.autonomia === 'Não participo das decisões da minha área'
  ) {
    out.push(
      'Com pouca autonomia, a responsabilidade sobre recursos fica limitada. O que falta de estrutura não deve ser confundido com falta de esforço do líder.',
    )
  } else if (ctx.autonomia === 'Decido sozinho na maioria das questões') {
    out.push(
      'Você tem boa autonomia. Cuide para que a decisão rápida venha acompanhada de registro e de comunicação ao time.',
    )
  }
  if (
    ctx.capacitacao === 'Não, aprendi na prática' ||
    ctx.capacitacao === 'Sim, treinamentos pontuais'
  ) {
    out.push(
      'Formação pontual ou prática costuma deixar lacunas em processos e indicadores. Vale escolher um eixo de estudo para os próximos meses.',
    )
  }
  if (ctx.tempo === 'Menos de 6 meses') {
    out.push(
      'Com menos de seis meses no cargo, parte dos resultados ainda depende de aprendizado. A pontuação mostra um ponto de partida.',
    )
  }
  if (ctx.tempo === 'Mais de 5 anos') {
    out.push(
      'Muito tempo na posição pede revisão periódica de método. A prática pode ter se tornado automática e sem questionamento.',
    )
  }
  if (!out.length) {
    out.push(
      'Seu contexto não aponta restrições estruturais fortes. Use o resultado para decidir onde concentrar energia.',
    )
  }
  return out
}

export function maskPhone(v: string): string {
  const d = v.replace(/\D/g, '').slice(0, 11)
  if (d.length <= 2) return d.length ? '(' + d : ''
  if (d.length <= 6) return '(' + d.slice(0, 2) + ') ' + d.slice(2)
  if (d.length <= 10) return '(' + d.slice(0, 2) + ') ' + d.slice(2, 6) + '-' + d.slice(6)
  return '(' + d.slice(0, 2) + ') ' + d.slice(2, 7) + '-' + d.slice(7)
}
