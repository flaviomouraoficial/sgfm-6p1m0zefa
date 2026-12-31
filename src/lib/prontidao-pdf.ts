// PDF do diagnóstico "Prontidão da Equipe" — mesmo padrão do
// termometro-pdf.ts: jsPDF puro, sem captura de DOM, logo vetorial,
// paleta navy #16265C / laranja #E85A2A.
import { jsPDF } from 'jspdf'
import { BLOCOS, faixaDe, PR_NAVY, PR_ORANGE } from '@/lib/prontidao-data'
import type { ProntidaoRegistro } from '@/services/prontidao'

const NAVY: [number, number, number] = [22, 38, 92]
const LARANJA: [number, number, number] = [232, 90, 42]
const NAVY_SUAVE: [number, number, number] = [234, 237, 246]
const CINZA: [number, number, number] = [100, 100, 100]
const CINZA_CLARO: [number, number, number] = [229, 231, 235]

const MARGEM = 15
const LARGURA_UTIL = 210 - MARGEM * 2
const LINK_WPP = 'https://wa.me/5543996291060'

export interface ProntidaoPdfDados {
  registro: ProntidaoRegistro
}

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.replace('#', ''), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

export async function carregarLogoProntidaoDataUrl(): Promise<string | undefined> {
  try {
    const svg = `
<svg xmlns="http://www.w3.org/2000/svg" width="420" height="500" viewBox="0 0 100 120">
  <path d="M50 8 L88 22 V58 C88 86 72 104 50 112 C28 104 12 86 12 58 V22 Z"
    fill="none" stroke="${PR_NAVY}" stroke-width="9" stroke-linejoin="round"/>
  <path d="M32 58 L45 72 L70 42" fill="none" stroke="${PR_ORANGE}"
    stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`
    const img = new Image()
    img.crossOrigin = 'anonymous'
    const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve()
      img.onerror = () => reject(new Error('logo'))
      img.src = url
    })
    const canvas = document.createElement('canvas')
    canvas.width = 420
    canvas.height = 500
    const ctx = canvas.getContext('2d')
    if (!ctx) return undefined
    ctx.drawImage(img, 0, 0, 420, 500)
    return canvas.toDataURL('image/png')
  } catch {
    return undefined
  }
}

export function gerarPdfProntidao(dados: ProntidaoPdfDados, logoDataUrl?: string): jsPDF {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' })
  const { registro } = dados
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
    const linhas = doc.splitTextToSize(texto || '—', LARGURA_UTIL)
    const alturaLinha = tamanho * 0.45
    quebrarSePreciso(linhas.length * alturaLinha + 4)
    linhas.forEach((linha: string) => {
      quebrarSePreciso(alturaLinha + 2)
      doc.text(linha, MARGEM, y)
      y += alturaLinha
    })
    y += 2.5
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
    linhas.forEach((linha: string) => {
      quebrarSePreciso(alturaLinha + 2)
      doc.text(linha, MARGEM + 6, y)
      y += alturaLinha
    })
    y += 1.5
  }

  // ---------- CAPA ----------
  doc.setFillColor(...NAVY)
  doc.rect(0, 0, 210, 297, 'F')

  if (logoDataUrl) {
    try {
      doc.addImage(logoDataUrl, 'PNG', 105 - 12, 42, 24, 29)
    } catch {
      desenhaLogoCapa(doc)
    }
  } else {
    desenhaLogoCapa(doc)
  }

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(26)
  doc.setTextColor(255, 255, 255)
  doc.text('Prontidão da Equipe', 105, 120, { align: 'center' })

  doc.setDrawColor(...LARANJA)
  doc.setLineWidth(1.2)
  doc.line(105 - 45, 128, 105 + 45, 128)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(13)
  doc.setTextColor(234, 237, 246)
  doc.text(
    `Diagnóstico da prontidão da equipe de\n${registro.empresa || registro.nome || '—'}`,
    105,
    142,
    { align: 'center' },
  )

  const faixa = faixaDe(registro.pontuacaoFinal ?? 0)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(46)
  doc.setTextColor(255, 255, 255)
  doc.text(String(registro.pontuacaoFinal ?? 0), 105, 180, { align: 'center' })
  doc.setFontSize(14)
  doc.text(faixa.classe, 105, 192, { align: 'center' })

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  doc.setTextColor(200, 206, 226)
  doc.text(`${registro.nome || ''}  ·  ${registro.data || ''}`, 105, 205, { align: 'center' })

  // ---------- SEÇÕES ----------
  doc.addPage()
  y = MARGEM + 6

  rotulo('Nota por dimensão')
  BLOCOS.forEach((bloco) => {
    const nota = registro.pontuacaoDimensoes?.[bloco.id] ?? 0
    itemComPonto(`${bloco.nome}: ${nota}/100`)
  })
  y += 3

  BLOCOS.forEach((bloco) => {
    rotulo(bloco.nome)
    paragrafo(bloco.descricao, { tamanho: 9.5, cor: CINZA })
    bloco.perguntas.forEach((pergunta, i) => {
      const nota = registro.respostas?.[`${bloco.id}:${i}`]
      itemComPonto(`${pergunta} — ${typeof nota === 'number' ? nota : 'sem resposta'}/5`)
    })
    y += 2
  })

  // Abertas
  quebrarSePreciso(20)
  rotulo('Respostas abertas')
  paragrafo('3 principais gargalos:', { negrito: true, tamanho: 9.5 })
  paragrafo(registro.respostasAbertas?.gargalos || '—')
  paragrafo('Principais forças:', { negrito: true, tamanho: 9.5 })
  paragrafo(registro.respostasAbertas?.forcas || '—')
  paragrafo('Plano de 90 dias:', { negrito: true, tamanho: 9.5 })
  paragrafo(registro.respostasAbertas?.plano90 || '—')

  // Classificação
  quebrarSePreciso(24)
  doc.setFillColor(...NAVY_SUAVE)
  const faixaCor = hexToRgb(faixa.cor)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(10)
  doc.setTextColor(...faixaCor)
  doc.text(`${faixa.classe} — ${registro.pontuacaoFinal ?? 0}/100`, MARGEM + 5, y + 4)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  doc.setTextColor(...CINZA)
  const linhasFaixa = doc.splitTextToSize(faixa.texto, LARGURA_UTIL - 10)
  doc.text(linhasFaixa, MARGEM + 5, y + 9.5)
  y += 10 + linhasFaixa.length * 4.5

  // ---------- CTA WHATSAPP clicável ----------
  quebrarSePreciso(30)
  doc.setFillColor(...NAVY)
  doc.rect(MARGEM, y, LARGURA_UTIL, 22, 'F')
  doc.setFillColor(...LARANJA)
  doc.rect(MARGEM, y, 3, 22, 'F')
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(11)
  doc.setTextColor(255, 255, 255)
  doc.text('Pronto para transformar a prontidão da sua equipe?', MARGEM + 7, y + 8)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9.5)
  doc.setTextColor(234, 237, 246)
  doc.text('Fale com a nossa equipe pelo WhatsApp: (43) 99629-1060', MARGEM + 7, y + 14.5)
  doc.link(MARGEM, y, LARGURA_UTIL, 22, { url: LINK_WPP })
  y += 30

  doc.setFont('helvetica', 'italic')
  doc.setFontSize(8.5)
  doc.setTextColor(...CINZA)
  doc.text(
    'SGFM — Sistema de Gestão e Formação de Mentores · Diagnóstico Prontidão da Equipe',
    105,
    290,
    { align: 'center' },
  )

  return doc
}

/** Logo vetorial do escudo desenhada diretamente com jsPDF (capa). */
function desenhaLogoCapa(doc: jsPDF) {
  const cx = 105
  const top = 45
  const w = 26
  const h = 32

  doc.setDrawColor(255, 255, 255)
  doc.setLineWidth(2.2)
  doc.lines(
    [
      [w, 0],
      [0, h * 0.5],
      [0, h * 0.6],
      [-w, 0],
      [0, -h * 0.6],
      [0, -h * 0.5],
    ],
    cx - w / 2,
    top,
    [1, 1],
    'D',
  )

  doc.setDrawColor(...LARANJA)
  doc.setLineWidth(2.6)
  doc.setLineCap('round')
  doc.line(cx - 8, top + 16, cx - 2, top + 23)
  doc.line(cx - 2, top + 23, cx + 9, top + 9)
}

export async function baixarPdfProntidao(dados: ProntidaoPdfDados) {
  const logo = await carregarLogoProntidaoDataUrl()
  const doc = gerarPdfProntidao(dados, logo)
  doc.save(`Prontidao-Equipe-${(dados.registro.nome || 'resposta').replace(/\s+/g, '-')}.pdf`)
}
