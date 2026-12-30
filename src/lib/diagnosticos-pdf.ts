// Apresentação comercial dos Diagnósticos do SaaS — PDF gerado com jsPDF,
// sem captura de DOM. Paleta da identidade usada nos PDFs do Termômetro:
// navy #16265C e laranja #E85A2A. Linguagem comercial, sem jargão técnico.
import { jsPDF } from 'jspdf'
import { carregarLogoDataUrl } from '@/lib/termometro-pdf'

const NAVY: [number, number, number] = [22, 38, 92]
const LARANJA: [number, number, number] = [232, 90, 42]
const NAVY_SUAVE: [number, number, number] = [234, 237, 246]
const CINZA: [number, number, number] = [100, 100, 100]
const CINZA_CLARO: [number, number, number] = [229, 231, 235]

const MARGEM = 15
const LARGURA_UTIL = 210 - MARGEM * 2

interface SecaoDiagnostico {
  nome: string
  subtitulo: string
  oQueE: string[]
  oQueAvalia: string
  itensAvaliados?: string[]
  oQueVoceRecebe: string[]
}

const SECOES: SecaoDiagnostico[] = [
  {
    nome: 'Termômetro da Liderança',
    subtitulo: 'Diagnóstico rápido da maturidade de liderança e gestão',
    oQueE: [
      'Um diagnóstico online, rápido e objetivo, que mede quão preparada está a liderança da empresa para conduzir times, resultados e mudanças.',
      'Quem responde vê uma série de afirmações sobre a própria atuação como líder e indica o quanto cada uma descreve a sua realidade, de "nunca é assim" até "sempre é assim". Antes das perguntas, o respondente conta em que momento a empresa está (se já tem gestão montada ou ainda está se preparando para estruturá-la) e escolhe o segmento do negócio, para que a leitura final considere a realidade dele.',
    ],
    oQueAvalia:
      'A liderança é medida em cinco blocos centrais, avaliados por afirmações práticas do dia a dia:',
    itensAvaliados: [
      'Visão e estratégia — se o líder sabe para onde quer levar o time e comunica esse caminho.',
      'Comunicação — se o líder se faz entender, ouve o time e dá retorno claro.',
      'Gestão de pessoas — como o líder seleciona, desenvolve, reconhece e lida com baixo desempenho.',
      'Resultados e execução — se metas, rotinas de acompanhamento e responsabilidade funcionam de verdade.',
      'Autodesenvolvimento — se o líder busca evoluir, ouvir críticas e se atualizar.',
    ],
    oQueVoceRecebe: [
      'Uma nota geral de 0 a 100, com uma leitura em faixa: Em risco, Em desenvolvimento, Em transição, Sólida ou Excepcional.',
      'Um "termômetro" visual da temperatura da liderança, para entender num relance o estágio atual.',
      'Barras por bloco, mostrando os pontos fortes e os pontos que precisam de atenção — inclusive em números, com quanto cada bloco está abaixo do desempenho dos outros.',
      'Uma leitura que considera o contexto e o segmento do negócio, com comentários específicos sobre o que aquele momento da empresa exige do líder.',
      'Um plano de próximos passos, com ações práticas sugeridas a partir dos menores desempenhos, além de respostas abertas do próprio líder sobre desafios, processo de decisão e visão de médio prazo.',
      'Relatório em PDF pronto para arquivar, apresentar à diretoria ou levar para uma conversa de mentoria.',
    ],
  },
  {
    nome: 'Avaliação Comportamental DISC',
    subtitulo: 'Perfil comportamental de colaboradores e líderes',
    oQueE: [
      'A metodologia DISC é uma das mais usadas no mundo para mapear como cada pessoa se comporta no trabalho. O respondente recebe um link, preenche nome e e-mail, lê instruções simples e responde uma série de questões em que escolhe a palavra que mais se aproxima de quem ele é — sem resposta certa ou errada. Ao final, a própria pessoa já vê o resultado na tela.',
    ],
    oQueAvalia:
      'Quatro dimensões do comportamento, a partir das escolhas em questões de palavras (incluindo como a pessoa se comporta sob pressão):',
    itensAvaliados: [
      'D (Dominância) — decisões, competitividade, postura diante de desafios e conflitos.',
      'I (Influência) — comunicação, entusiasmo, sociabilidade e capacidade de persuadir.',
      'S (Estabilidade) — paciência, constância, trabalho em equipe e tolerância a mudanças.',
      'C (Conformidade) — atenção a detalhes, organização, precisão e apego a normas e qualidade.',
    ],
    oQueVoceRecebe: [
      'O perfil predominante do colaborador (D, I, S ou C) e a pontuação de cada uma das quatro dimensões.',
      'Descrição completa do perfil: pontos fortes, estilo de comunicação, como essa pessoa age sob pressão e pontos a desenvolver.',
      'Sugestões práticas de como interagir, liderar e extrair o melhor de cada perfil.',
      'Gráfico com a distribuição das dimensões, ideal para feedbacks e conversas de desenvolvimento.',
      'Relatório visual pronto para compartilhar — em tela e em impressão/PDF.',
    ],
  },
  {
    nome: 'Pesquisa de Satisfação do Contratante',
    subtitulo: 'Aferição pós-entrega, do primeiro contato à continuidade',
    oQueE: [
      'Uma pesquisa enviada ao contratante depois da entrega (palestra, treinamento, mentoria ou consultoria), dividida em etapas curtas: identificação, notas da entrega, recomendação, decisão de compra, perguntas abertas e continuidade. O formulário deixa claro que itens que não se aplicam devem ser marcados como "Não se aplica" — em vez de forçar uma nota — para que o resultado reflita a real opinião.',
    ],
    oQueAvalia:
      'A entrega é avaliada item a item, em escala de 0 a 10, com texto de apoio que explica o que é uma nota baixa e uma nota alta:',
    itensAvaliados: [
      'Aderência ao que foi proposto e cumprimento de prazos.',
      'Qualidade técnica do conteúdo e conhecimento do instrutor/facilitador.',
      'Condução das atividades, carga horária e material de apoio.',
      'Relacionamento com o consultor e comunicação e alinhamento prévio.',
      'Rotinas administrativas (contratos, notas fiscais, agenda) e resolução de problemas.',
      'Relação entre valor e investimento, além de uma nota geral do projeto.',
      'Nota de recomendação ("você recomendaria?"), fatores que pesaram na decisão de contratar, respostas abertas sobre o que funcionou e o que melhorar, e interesse em continuidade.',
    ],
    oQueVoceRecebe: [
      'Média de cada item avaliado e nota geral do projeto, sempre desconsiderando os "Não se aplica" — para a média ser honesta.',
      'Percentual de notas 9 e 10 em cada item e índice de recomendação (detratores, neutros e promotores), a métrica clássica de quem indica e quem não indicaria.',
      'Classificação de cada item como "no alvo" ou fora do alvo, conforme as metas de qualidade definidas, para saber exatamente onde agir.',
      'Evolução temporal por projeto/mês: dá para comparar entregas e ver se a qualidade está subindo ou caindo.',
      'Recortes por tipo de entrega, cargo e papel na contratação — quem decide enxerga o que mais pesou na compra e de onde vêm os clientes.',
      'Autorização de depoimento e pedido de contato para continuidade, transformando a pesquisa em oportunidade comercial.',
    ],
  },
  {
    nome: 'Assessment de Gestão',
    subtitulo: 'Diagnóstico profundo da gestão da empresa (inclui modelos 360°)',
    oQueE: [
      'Uma avaliação completa da maturidade de gestão da empresa, respondida pelo cliente no ambiente de diagnóstico. Cada diagnóstico é montado sob medida: as áreas e perguntas são definidas por quem administra, e o formato das respostas depende do modelo escolhido — de notas de 0 a 3 (do "inexistente/crítico" ao "otimizado/excelente") a escalas de 0 a 10 ("nada a ver" a "totalmente").',
      'Nos modelos 360°, antes de começar cada respondente indica seu nível de atuação em relação ao avaliado (estratégico, tático ou operacional), permitindo comparar como gestores, pares e time enxergam o mesmo líder ou área. O respondente avança questão a questão, com barra de progresso, e pode voltar sem perder o que já respondeu.',
    ],
    oQueAvalia:
      'As dimensões da gestão que forem definidas para aquele cliente — áreas típicas incluem liderança, processos, pessoas, finanças, mercado e resultados — com perguntas direcionadas a cada dimensão.',
    oQueVoceRecebe: [
      'Nota de cada dimensão (de 0 a 10) e nota geral média da empresa.',
      'Classificação em faixas: Crise, Risco, Atenção, Potencial ou Excelência — uma tradução direta do nível de maturidade.',
      'Radar com o desempenho de todas as dimensões, para ver de imediato onde a empresa está forte e onde está frágil.',
      'Se existirem respostas de mais de um nível (360°), a comparação entre como cada nível enxerga o avaliado.',
      'Resultado salvo e disponível no painel do cliente, para acompanhar a evolução entre avaliações.',
    ],
  },
  {
    nome: 'Prisma',
    subtitulo: 'Radiografia do executivo: execução, relacionamento, comportamento e potencial',
    oQueE: [
      'Uma avaliação focada no executivo: o próprio líder responde a uma série de práticas do seu dia a dia e indica, em escala de 0 a 10 — do "nada a ver" ao "totalmente" — o quanto cada uma descreve a sua atuação real. São questões objetivas, apresentadas uma a uma com barra de progresso, e o respondente pode voltar e revisar sem perder o que já respondeu.',
    ],
    oQueAvalia:
      'Quatro dimensões do desempenho do executivo, medidas por um conjunto de práticas concretas de cada área:',
    itensAvaliados: [
      'Execução — como a pessoa entrega: ritmo, cumprimento do que planeja e capacidade de tirar coisas do papel.',
      'Relacionamento — como a pessoa se conecta: comunicação, influência e qualidade das relações com o time e com pares.',
      'Comportamento — como a pessoa se conduz: postura, disciplina e consistência entre o que fala e o que faz.',
      'Potencial — como a pessoa evolui: abertura para crescer, assumir desafios maiores e se preparar para o próximo passo.',
    ],
    oQueVoceRecebe: [
      'Nota de cada uma das quatro dimensões (de 0 a 10) e nota geral do executivo.',
      'Classificação em faixas: Crise, Risco, Atenção, Potencial ou Excelência.',
      'Radar com o desempenho nas quatro dimensões, para ver de imediato onde o executivo está forte e onde precisa estruturar.',
      'Leitura qualitativa por dimensão: o que já é ponto de maturidade, onde cabe padronização de práticas e onde há risco exigindo ação imediata.',
      'Resultado salvo no painel do cliente, permitindo comparar avaliações feitas em momentos diferentes e acompanhar a evolução.',
      'Relatório em PDF pronto para apresentar e para embasar conversas de desenvolvimento.',
    ],
  },
  {
    nome: 'Diagnóstico de Gestão',
    subtitulo: 'Raio-X da maturidade da gestão em quatro áreas essenciais',
    oQueE: [
      'Uma avaliação estruturada de como está a gestão da empresa como um todo. O respondente percorre uma checklist de práticas de gestão e indica, para cada uma, em que nível ela está implementada na empresa, numa escala de quatro níveis: inexistente/crítico, inicial/básico, parcial/bom e otimizado/excelente. É o retrato honesto do "chão" da gestão — sem depender da impressão de uma pessoa só.',
    ],
    oQueAvalia:
      'Quatro áreas fundamentais do negócio, cada uma medida por um conjunto de práticas específicas:',
    itensAvaliados: [
      'Governança — decisões, papéis, regras do jogo e controle do dono sobre o negócio.',
      'Equipe — como as pessoas são escolhidas, orientadas, acompanhadas e desenvolvidas.',
      'Processos — se o trabalho rotineiro tem método, padrão e funciona sem depender de heróis.',
      'Resultados — metas, indicadores, acompanhamento de números e rentabilidade.',
    ],
    oQueVoceRecebe: [
      'Nota de cada área (de 0 a 10) e nota geral da maturidade de gestão da empresa.',
      'Classificação em faixas: Crise, Risco, Atenção, Potencial ou Excelência.',
      'Radar com as quatro áreas, mostrando de imediato onde a gestão está sólida e onde está exposta.',
      'Análise qualitativa por área: o que já está otimizado e controlado, onde faltam padrões e onde a empresa corre risco real.',
      'Resultado salvo no painel do cliente, para refazer o diagnóstico depois e medir o avanço da gestão.',
      'Relatório em PDF pronto para levar à diretoria e orientar o plano de ação.',
    ],
  },
  {
    nome: 'Strategic 360°',
    subtitulo: 'Avaliação 360 graus da liderança, com a visão de todos os níveis',
    oQueE: [
      'Uma avaliação em que o líder não responde só sobre si mesmo: cada pessoa convidada a participar indica primeiro o seu nível de atuação em relação ao avaliado — estratégico (diretoria), tático (gerência e coordenação) ou operacional (analistas e assistentes) — e só então responde. Assim, a mesma liderança é avaliada por quem está acima, ao lado e abaixo dela, revelando se a imagem que o líder tem de si coincide com o que o time vivencia.',
    ],
    oQueAvalia:
      'Oito dimensões da liderança em ação, avaliadas em escala de 0 ("nada a ver") a 10 ("totalmente") por todos os níveis da organização:',
    itensAvaliados: [
      'Clareza — se todos entendem o rumo, as prioridades e o papel de cada um.',
      'Pessoas — como o líder seleciona, desenvolve e valoriza o time.',
      'Processos — se existe método no trabalho e as coisas fluem sem improviso.',
      'Indicadores — se números e metas são acompanhados de perto e fazem sentido para o time.',
      'Execução — se o combinado vira entregue: prazos, responsabilidade e resultado.',
      'Clima — o ambiente e a motivação que a liderança gera no dia a dia.',
      'Remuneração — como reconhecimento e remuneração são vistos e trabalhados.',
      'Feedback — se as pessoas recebem retorno claro, frequente e útil sobre o seu trabalho.',
    ],
    oQueVoceRecebe: [
      'Nota de cada dimensão (de 0 a 10) e nota geral do avaliado, com classificação em faixas: Crise, Risco, Atenção, Potencial ou Excelência.',
      'A visão marcada de cada respondente registrada no relatório, permitindo comparar como os diferentes níveis enxergam o mesmo líder.',
      'Radar com as oito dimensões, para identificar de imediato os pontos fortes e as lacunas de comportamento ou alinhamento.',
      'Leitura qualitativa por dimensão: comportamentos sólidos e alinhados, pontos que pedem desenvolvimento de competências específicas ou lacunas que exigem um plano de desenvolvimento individual.',
      'Comparação entre avaliações realizadas em momentos diferentes, para medir o efeito do desenvolvimento.',
      'Espaço para as considerações do consultor no relatório, que fica disponível no painel do cliente e em PDF.',
    ],
  },
]

export function gerarPdfDiagnosticos(logoDataUrl?: string): jsPDF {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' })
  let y = 0

  function quebrarSePreciso(altura: number) {
    if (y + altura > 285) {
      doc.addPage()
      y = MARGEM
    }
  }

  function paragrafo(
    texto: string,
    opts: { cor?: [number, number, number]; negrito?: boolean; tamanho?: number } = {},
  ) {
    const tamanho = opts.tamanho ?? 10
    doc.setFont('helvetica', opts.negrito ? 'bold' : 'normal')
    doc.setFontSize(tamanho)
    doc.setTextColor(...(opts.cor ?? CINZA))
    const linhas = doc.splitTextToSize(texto, LARGURA_UTIL)
    const alturaLinha = tamanho * 0.45
    quebrarSePreciso(linhas.length * alturaLinha + 4)
    linhas.forEach((linha: string) => {
      quebrarSePreciso(alturaLinha + 2)
      doc.text(linha, MARGEM, y)
      y += alturaLinha
    })
    y += 2.5
  }

  function tituloSecao(texto: string) {
    quebrarSePreciso(20)
    y += 4
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(14)
    doc.setTextColor(...NAVY)
    doc.text(texto, MARGEM, y)
    y += 4.5
    doc.setDrawColor(...LARANJA)
    doc.setLineWidth(0.9)
    doc.line(MARGEM, y, MARGEM + 30, y)
    y += 7
  }

  function subtitulo(texto: string) {
    paragrafo(texto, { cor: LARANJA, negrito: true, tamanho: 10.5 })
    y += 0.5
  }

  function rotulo(texto: string) {
    quebrarSePreciso(12)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(11)
    doc.setTextColor(...NAVY)
    doc.text(texto, MARGEM, y)
    y += 6
  }

  function itemComPonto(texto: string) {
    doc.setFillColor(...LARANJA)
    doc.circle(MARGEM + 1.4, y - 1.2, 0.9, 'F')
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(9.5)
    doc.setTextColor(...CINZA)
    const linhas = doc.splitTextToSize(texto, LARGURA_UTIL - 6)
    const alturaLinha = 4.3
    quebrarSePreciso(linhas.length * alturaLinha + 3)
    linhas.forEach((linha: string, i: number) => {
      quebrarSePreciso(alturaLinha + 2)
      doc.text(linha, MARGEM + 6, y)
      y += alturaLinha
    })
    y += 1.5
  }

  // ---------- CAPA ----------
  doc.setFillColor(...NAVY)
  doc.rect(0, 0, 210, 297, 'F')

  // Logo: usa a imagem real da marca quando disponível (canvas a partir do
  // SVG da LogoTermometro); fallback com formas vetoriais do jsPDF.
  if (logoDataUrl) {
    try {
      doc.addImage(logoDataUrl, 'PNG', 105 - 12, 42, 24, 48)
    } catch {
      desenhaLogoCapa(doc)
    }
  } else {
    desenhaLogoCapa(doc)
  }

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(30)
  doc.setTextColor(255, 255, 255)
  doc.text('SGFM — Diagnósticos', 105, 150, { align: 'center' })

  doc.setDrawColor(...LARANJA)
  doc.setLineWidth(1.2)
  doc.line(105 - 45, 158, 105 + 45, 158)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(13)
  doc.setTextColor(234, 237, 246)
  doc.text(
    'Apresentação dos diagnósticos disponíveis: o que fazem,\no que avaliam e o que você recebe.',
    105,
    172,
    { align: 'center' },
  )

  // Lista dos diagnósticos na capa
  const nomes = SECOES.map((s) => s.nome)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(11)
  let yc = 200
  nomes.forEach((n) => {
    doc.setTextColor(255, 255, 255)
    doc.text(`•  ${n}`, 105, yc, { align: 'center' })
    yc += 8
  })

  // ---------- SEÇÕES ----------
  doc.addPage()
  y = MARGEM + 6

  for (const secao of SECOES) {
    // Cabeçalho colorido da seção
    quebrarSePreciso(30)
    doc.setFillColor(...NAVY)
    doc.rect(MARGEM, y - 4, LARGURA_UTIL, 16, 'F')
    doc.setFillColor(...LARANJA)
    doc.rect(MARGEM, y - 4, 3, 16, 'F')
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(13)
    doc.setTextColor(255, 255, 255)
    doc.text(secao.nome, MARGEM + 7, y + 5)
    y += 20

    subtitulo(secao.subtitulo)

    rotulo('O que é')
    secao.oQueE.forEach((p) => paragrafo(p))

    rotulo('O que avalia')
    paragrafo(secao.oQueAvalia)
    if (secao.itensAvaliados) {
      secao.itensAvaliados.forEach((i) => itemComPonto(i))
      y += 1.5
    }

    rotulo('O que você recebe')
    secao.oQueVoceRecebe.forEach((i) => itemComPonto(i))

    // Separador entre seções
    y += 3
    quebrarSePreciso(10)
    doc.setDrawColor(...CINZA_CLARO)
    doc.setLineWidth(0.4)
    doc.line(MARGEM, y, MARGEM + LARGURA_UTIL, y)
    y += 4
  }

  // ---------- ENCERRAMENTO ----------
  quebrarSePreciso(24)
  doc.setFillColor(...NAVY_SUAVE)
  doc.rect(MARGEM, y - 3, LARGURA_UTIL, 16, 'F')
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(10)
  doc.setTextColor(...NAVY)
  doc.text('Quer aplicar algum destes diagnósticos na sua empresa?', MARGEM + 5, y + 4)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  doc.setTextColor(...CINZA)
  doc.text(
    'Fale com a nossa equipe: combinamos o formato e enviamos o link de cada diagnóstico.',
    MARGEM + 5,
    y + 9.5,
  )
  y += 22

  doc.setFont('helvetica', 'italic')
  doc.setFontSize(8.5)
  doc.setTextColor(...CINZA)
  doc.text(
    'SGFM — Sistema de Gestão e Formação de Mentores · Documento de apresentação',
    105,
    290,
    {
      align: 'center',
    },
  )

  return doc
}

/** Logo vetorial do termômetro desenhada diretamente com jsPDF (capa). */
function desenhaLogoCapa(doc: jsPDF) {
  const cx = 105
  const top = 55
  const w = 12
  const h = 34
  const r = 8

  doc.setDrawColor(255, 255, 255)
  doc.setLineWidth(2.4)
  // Corpo do termômetro (formato cápsula)
  doc.roundedRect(cx - w / 2, top, w, h + r, w / 2, w / 2, 'D')

  // Bulbo
  doc.setFillColor(...LARANJA)
  doc.circle(cx, top + h, r * 0.9, 'F')

  // Setas/coluna central laranja
  doc.setFillColor(...LARANJA)
  doc.rect(cx - w / 6, top + 10, w / 3, h - 10, 'F')
  doc.setFillColor(...LARANJA)
  doc.circle(cx, top + 8, w / 6, 'F')

  // Marcas laterais
  doc.setDrawColor(255, 255, 255)
  doc.setLineWidth(1.4)
  ;[18, 26, 34].forEach((dy) => {
    doc.line(cx + w / 2 + 2, top + dy, cx + w / 2 + 7, top + dy)
  })
}

export async function baixarPdfDiagnosticos() {
  const logo = await carregarLogoDataUrl()
  const doc = gerarPdfDiagnosticos(logo)
  doc.save('SGFM-Diagnosticos.pdf')
}
