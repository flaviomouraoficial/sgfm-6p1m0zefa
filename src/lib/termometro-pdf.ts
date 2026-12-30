// Gerador de PDF do Termômetro da Liderança — conteúdo montado explicitamente
// com jsPDF (nada de captura de DOM), usando a paleta da logo:
// navy #16265C e laranja #E85A2A. Fiel ao resultado mostrado em /termometro:
// pontuação geral, faixa, termômetro, barras por bloco, pontos fortes, gaps,
// leitura do contexto/segmento, bloco 6 (quando houver) e próximos passos.
import { jsPDF } from 'jspdf'
import {
  TL_NAVY,
  TL_ORANGE,
  TL_NAVY_SUAVE,
  WHATSAPP_LINK,
  segmentParagraph,
  contextComments,
  prepScore,
  prepBand,
  PREP_STATEMENTS,
} from '@/lib/termometro-data'
import type { Scores } from '@/lib/termometro-data'

export interface TermometroPdfDados {
  nome: string
  email: string
  whatsapp: string
  segmento: string
  data: string // ISO
  scores: Scores
  preparando: boolean
  prep: Record<string, number>
  abertas: { desafio: string; decisao: string; noventa: string }
  ctx: Record<string, string>
  logoDataUrl?: string
  /** Link do botão de contrato (padrão: WhatsApp da tela de resultado). */
  linkContrato?: string
  textoContrato?: string
}

const NAVY: [number, number, number] = [22, 38, 92]
const LARANJA: [number, number, number] = [232, 90, 42]
const NAVY_SUAVE: [number, number, number] = [234, 237, 246]
const CINZA: [number, number, number] = [100, 100, 100]
const CINZA_CLARO: [number, number, number] = [229, 231, 235]

const MARGEM = 15
const LARGURA_UTIL = 210 - MARGEM * 2

export async function carregarLogoDataUrl(): Promise<string | undefined> {
  try {
    // Desenha o SVG da LogoTermometro em canvas para embutir no PDF.
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="180" height="360" viewBox="0 0 90 180">
      <path d="M18 22 a27 27 0 0 1 54 0 v110 a27 27 0 1 1 -54 0 Z" fill="none" stroke="${TL_NAVY}" stroke-width="11"/>
      <circle cx="45" cy="146" r="17" fill="${TL_ORANGE}"/>
      <path d="M45 62 L60 40 L45 18 L30 40 Z" fill="${TL_ORANGE}"/>
      <rect x="40" y="34" width="10" height="98" fill="${TL_ORANGE}"/>
      <g stroke="${TL_NAVY}" stroke-width="7" stroke-linecap="round">
        <line x1="78" y1="62" x2="87" y2="62"/><line x1="78" y1="84" x2="87" y2="84"/><line x1="78" y1="106" x2="87" y2="106"/>
      </g>
    </svg>`
    const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
    const img = new Image()
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve()
      img.onerror = () => reject(new Error('logo'))
      img.src = url
    })
    const canvas = document.createElement('canvas')
    canvas.width = 180
    canvas.height = 360
    const ctx = canvas.getContext('2d')
    if (!ctx) return undefined
    ctx.drawImage(img, 0, 0, 180, 360)
    return canvas.toDataURL('image/png')
  } catch {
    return undefined
  }
}

export function gerarPdfTermometro(dados: TermometroPdfDados): jsPDF {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' })
  const { scores } = dados
  let y = 0

  const dataBR = new Date(dados.data).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  })

  function quebrarSePreciso(altura: number) {
    if (y + altura > 285) {
      doc.addPage()
      y = MARGEM
    }
  }

  function titulo(texto: string) {
    quebrarSePreciso(16)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(13)
    doc.setTextColor(...NAVY)
    doc.text(texto, MARGEM, y)
    y += 4
    doc.setDrawColor(...LARANJA)
    doc.setLineWidth(0.8)
    doc.line(MARGEM, y, MARGEM + 26, y)
    y += 6
  }

  function paragrafo(
    texto: string,
    opts: { cor?: [number, number, number]; negrito?: boolean; tamanho?: number } = {},
  ) {
    const tamanho = opts.tamanho ?? 9.5
    doc.setFont('helvetica', opts.negrito ? 'bold' : 'normal')
    doc.setFontSize(tamanho)
    doc.setTextColor(...(opts.cor ?? [40, 40, 40]))
    const linhas = doc.splitTextToSize(texto, LARGURA_UTIL)
    const altura = linhas.length * (tamanho * 0.46) + 2
    quebrarSePreciso(Math.min(altura, 40))
    doc.text(linhas, MARGEM, y, { baseline: 'top' })
    y += altura
  }

  function bullet(bloco: string, texto: string, nota: number, acao?: string | null) {
    quebrarSePreciso(12)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(9.5)
    doc.setTextColor(...NAVY)
    const prefixo = '• ' + bloco + ': '
    doc.text(prefixo, MARGEM, y, { baseline: 'top' })
    const offset = doc.getTextWidth(prefixo)
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(40, 40, 40)
    const l2 = doc.splitTextToSize(texto + ' (nota ' + nota + ')', LARGURA_UTIL - offset)
    doc.text(l2, MARGEM + offset, y, { baseline: 'top' })
    y += l2.length * 4.4 + 1
    if (acao) {
      doc.setFont('helvetica', 'italic')
      doc.setFontSize(8.5)
      doc.setTextColor(...CINZA)
      const la = doc.splitTextToSize('Ação das próximas duas semanas: ' + acao, LARGURA_UTIL - 4)
      quebrarSePreciso(la.length * 3.9 + 4)
      doc.text(la, MARGEM + 4, y, { baseline: 'top' })
      y += la.length * 3.9 + 3
    }
  }

  // ---------- Cabeçalho ----------
  doc.setFillColor(...NAVY)
  doc.rect(0, 0, 210, 34, 'F')
  if (dados.logoDataUrl) {
    try {
      doc.addImage(dados.logoDataUrl, 'PNG', MARGEM, 3, 10, 26)
    } catch {
      /* logo opcional */
    }
  }
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(16)
  doc.setTextColor(255, 255, 255)
  doc.text('TERMÔMETRO DA LIDERANÇA', MARGEM + (dados.logoDataUrl ? 14 : 0), 14)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  doc.text(
    'Diagnóstico individual de prática de liderança',
    MARGEM + (dados.logoDataUrl ? 14 : 0),
    21,
  )
  doc.setFontSize(8)
  doc.text(dataBR, 210 - MARGEM, 14, { align: 'right' })
  y = 44

  // ---------- Identificação ----------
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(11)
  doc.setTextColor(...NAVY)
  doc.text(dados.nome || 'Participante', MARGEM, y)
  y += 5
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8.5)
  doc.setTextColor(...CINZA)
  const contato = [dados.email, dados.whatsapp, dados.segmento].filter(Boolean).join('  •  ')
  doc.text(contato, MARGEM, y)
  y += 8

  // ---------- Faixa de pontuação ----------
  const alturaFaixa = 44
  doc.setFillColor(...NAVY_SUAVE)
  doc.roundedRect(MARGEM, y, LARGURA_UTIL, alturaFaixa, 3, 3, 'F')
  const cy = y + alturaFaixa / 2
  // termômetro desenhado
  const tx = MARGEM + 16
  doc.setFillColor(...CINZA_CLARO)
  doc.setDrawColor(...NAVY)
  doc.roundedRect(tx - 5, cy - 18, 10, 32, 5, 5, 'FD')
  doc.setFillColor(...LARANJA)
  doc.circle(tx, cy + 14, 5.5, 'F')
  const alturaColuna = 26 * (scores.overall / 100)
  doc.roundedRect(tx - 2.5, cy + 14 - alturaColuna - 4, 5, alturaColuna, 2.5, 2.5, 'F')

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  doc.setTextColor(...CINZA)
  doc.text('PONTUAÇÃO GERAL', MARGEM + 36, cy - 12)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(30)
  doc.setTextColor(...NAVY)
  doc.text(String(scores.overall), MARGEM + 36, cy + 1)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  doc.setTextColor(...CINZA)
  doc.text('de 0 a 100', MARGEM + 36, cy + 6)

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(12)
  doc.setTextColor(...LARANJA)
  doc.text(scores.band.name, MARGEM + 80, cy - 6)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  doc.setTextColor(40, 40, 40)
  const linhasFaixa = doc.splitTextToSize(scores.band.text, LARGURA_UTIL - 86)
  doc.text(linhasFaixa, MARGEM + 80, cy - 1)
  y += alturaFaixa + 10

  // ---------- Pontuação por bloco ----------
  titulo('Pontuação por bloco')
  scores.blockScores.forEach((b) => {
    quebrarSePreciso(12)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(9)
    doc.setTextColor(40, 40, 40)
    doc.text(b.name, MARGEM, y)
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(...NAVY)
    doc.text(b.pct + '%', 210 - MARGEM, y, { align: 'right' })
    y += 4.5
    // trilha
    doc.setFillColor(...CINZA_CLARO)
    doc.roundedRect(MARGEM, y, LARGURA_UTIL, 3, 1.5, 1.5, 'F')
    doc.setFillColor(...LARANJA)
    doc.roundedRect(MARGEM, y, Math.max(3, (LARGURA_UTIL * b.pct) / 100), 3, 1.5, 1.5, 'F')
    y += 7
  })
  y += 3

  // ---------- Pontos fortes ----------
  titulo('Pontos fortes')
  const fortes = scores.items
    .filter((i) => i.score >= 4)
    .sort((a, b) => b.score - a.score)
    .slice(0, 8)
  if (!fortes.length) {
    paragrafo('Ainda não há afirmações com nota 4 ou 5.')
  } else {
    fortes.forEach((f) => bullet(f.bloco, f.text, f.score))
  }
  y += 3

  // ---------- Gaps ----------
  titulo('Gaps a desenvolver')
  const gaps = scores.items
    .filter((i) => i.score <= 2)
    .sort((a, b) => a.score - b.score)
    .slice(0, 8)
  if (!gaps.length) {
    paragrafo('Nenhum gap com nota 1 ou 2. Continue monitorando os blocos com nota 3.')
  } else {
    gaps.forEach((g) => bullet(g.bloco, g.text, g.score, g.action))
  }
  y += 3

  // ---------- Contexto ----------
  titulo('Leitura do seu contexto')
  const comentarios = contextComments(dados.ctx || {})
  if (comentarios.length) {
    comentarios.forEach((c) => paragrafo('• ' + c))
  }
  y += 2

  // ---------- Segmento ----------
  titulo('Leitura do seu segmento')
  paragrafo(segmentParagraph(dados.segmento || ''))
  y += 2

  // ---------- Bloco 6 ----------
  if (dados.preparando) {
    titulo('Bloco 6, Preparação para liderar')
    paragrafo(
      'Este bloco mede a preparação, não o exercício da liderança. Ele não entra na pontuação geral.',
      { cor: CINZA, tamanho: 8.5 },
    )
    const ps = prepScore(dados.prep)
    quebrarSePreciso(14)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(9)
    doc.setTextColor(...NAVY)
    doc.text('Nota de preparação: ' + ps + '%', MARGEM, y)
    y += 4.5
    doc.setFillColor(...CINZA_CLARO)
    doc.roundedRect(MARGEM, y, LARGURA_UTIL, 3, 1.5, 1.5, 'F')
    doc.setFillColor(...LARANJA)
    doc.roundedRect(MARGEM, y, Math.max(3, (LARGURA_UTIL * ps) / 100), 3, 1.5, 1.5, 'F')
    y += 6
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(9)
    doc.setTextColor(40, 40, 40)
    doc.text(prepBand(dados.prep), MARGEM, y)
    y += 7

    const pv = PREP_STATEMENTS.map((t, i) => ({ t, v: dados.prep[String(i)] })).filter(
      (x) => x.v !== undefined,
    )
    const st = pv
      .filter((x) => (x.v as number) >= 4)
      .sort((a, b) => (b.v as number) - (a.v as number))
    const gp = pv
      .filter((x) => (x.v as number) <= 2)
      .sort((a, b) => (a.v as number) - (b.v as number))
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(9)
    doc.setTextColor(...NAVY)
    doc.text('Pontos fortes (preparação)', MARGEM, y)
    y += 5
    if (!st.length) paragrafo('Ainda não há afirmações com nota 4 ou 5.')
    else st.forEach((x) => paragrafo('• ' + x.t + ' (nota ' + x.v + ')'))
    y += 2
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(9)
    doc.setTextColor(...NAVY)
    doc.text('Gaps a desenvolver (preparação)', MARGEM, y)
    y += 5
    if (!gp.length) paragrafo('Nenhum gap com nota 1 ou 2 neste bloco.')
    else gp.forEach((x) => paragrafo('• ' + x.t + ' (nota ' + x.v + ')'))
  }

  // ---------- Botão de contrato (clicável) ----------
  // Mesmo destino do botão da tela de resultado (WhatsApp), aberto em nova aba.
  const linkContrato = dados.linkContrato || WHATSAPP_LINK
  const textoContrato = dados.textoContrato || 'Falar sobre o meu diagnóstico no WhatsApp'
  quebrarSePreciso(14)
  const ALTURA_BTN = 10
  const LARGURA_BTN = 90
  doc.setFillColor(...LARANJA)
  doc.roundedRect(MARGEM, y, LARGURA_BTN, ALTURA_BTN, 2, 2, 'F')
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(9.5)
  doc.setTextColor(255, 255, 255)
  doc.text(textoContrato, MARGEM + LARGURA_BTN / 2, y + ALTURA_BTN / 2 + 1.2, { align: 'center' })
  doc.link(MARGEM, y, LARGURA_BTN, ALTURA_BTN, { url: linkContrato })
  y += ALTURA_BTN + 6

  // ---------- Respostas abertas ----------
  const abertas = dados.abertas
  if (abertas && (abertas.desafio || abertas.decisao || abertas.noventa)) {
    y += 3
    titulo('Suas respostas abertas')
    if (abertas.desafio) {
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(9)
      doc.setTextColor(...NAVY)
      quebrarSePreciso(8)
      doc.text('Maior desafio de liderança hoje', MARGEM, y)
      y += 4.5
      paragrafo(abertas.desafio)
    }
    if (abertas.decisao) {
      quebrarSePreciso(8)
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(9)
      doc.setTextColor(...NAVY)
      doc.text('Decisão difícil recente', MARGEM, y)
      y += 4.5
      paragrafo(abertas.decisao)
    }
    if (abertas.noventa) {
      quebrarSePreciso(8)
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(9)
      doc.setTextColor(...NAVY)
      doc.text('Foco dos próximos 90 dias', MARGEM, y)
      y += 4.5
      paragrafo(abertas.noventa)
    }
  }

  // ---------- Rodapé em todas as páginas ----------
  const total = doc.getNumberOfPages()
  for (let p = 1; p <= total; p++) {
    doc.setPage(p)
    doc.setDrawColor(...CINZA_CLARO)
    doc.setLineWidth(0.3)
    doc.line(MARGEM, 288, 210 - MARGEM, 288)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(7.5)
    doc.setTextColor(...CINZA)
    doc.text('Termômetro da Liderança • por Flávio • Convite: (43) 99629-1060', MARGEM, 293)
    doc.text('Página ' + p + ' de ' + total, 210 - MARGEM, 293, { align: 'right' })
  }

  return doc
}

export function baixarPdfTermometro(dados: TermometroPdfDados) {
  const doc = gerarPdfTermometro(dados)
  const nome = (dados.nome || 'participante')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .toLowerCase()
  doc.save('termometro-lideranca-' + nome + '.pdf')
}
