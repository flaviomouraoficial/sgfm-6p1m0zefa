// Visualização do PDF de uma resposta do Termômetro no admin.
// Reutiliza o gerador dedicado (src/lib/termometro-pdf.ts) — o mesmo da página
// pública — montando os dados a partir do registro gravado em
// v1_termometro_respostas. O PDF é renderizado em um <iframe> via blob URL,
// com botão de download (doc.save) e título acessível.
import { useEffect, useRef, useState } from 'react'
import type { jsPDF } from 'jspdf'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Loader2 } from 'lucide-react'
import {
  baixarPdfTermometro,
  carregarLogoDataUrl,
  gerarPdfTermometro,
  type TermometroPdfDados,
} from '@/lib/termometro-pdf'
import { computeScores, ehPreparando } from '@/lib/termometro-data'
import { TL_NAVY } from '@/lib/termometro-data'
import type { TermometroRegistro } from '@/services/termometro'

/** Monta o objeto de dados do PDF a partir da resposta gravada —
 *  mesma forma que a página pública alimenta gerarPdfTermometro. */
export function montarDadosPdf(r: TermometroRegistro, logoDataUrl?: string): TermometroPdfDados {
  const bloco6 = r.bloco6 && Object.keys(r.bloco6).length ? r.bloco6 : null
  const preparando = bloco6 != null || ehPreparando(r.contexto || {})
  return {
    nome: r.nome || 'Participante',
    email: r.email || '',
    whatsapp: r.whatsapp || '',
    segmento: r.segmento || '',
    data: r.data || r.created || new Date().toISOString(),
    scores: computeScores(r.avaliacao || {}),
    preparando,
    prep: bloco6 || {},
    abertas: {
      desafio: r.respostasAbertas?.desafio || '',
      decisao: r.respostasAbertas?.decisao || '',
      noventa: r.respostasAbertas?.noventa || '',
    },
    ctx: r.contexto || {},
    logoDataUrl,
  }
}

interface Props {
  registro: TermometroRegistro | null
  onClose: () => void
}

export function VerPdfRespostaDialog({ registro, onClose }: Props) {
  const open = !!registro
  const [url, setUrl] = useState<string | null>(null)
  const [gerando, setGerando] = useState(false)
  const docRef = useRef<jsPDF | null>(null)
  const urlRef = useRef<string | null>(null)

  useEffect(() => {
    if (!open || !registro) return
    let ativo = true
    setGerando(true)
    setUrl(null)
    ;(async () => {
      try {
        const logoDataUrl = await carregarLogoDataUrl()
        const doc = gerarPdfTermometro(montarDadosPdf(registro, logoDataUrl))
        if (!ativo) return
        docRef.current = doc
        const blobUrl = doc.output('bloburl') as unknown as string
        urlRef.current = blobUrl
        setUrl(blobUrl)
      } catch (err) {
        console.error('Falha ao gerar o PDF da resposta:', err)
      } finally {
        if (ativo) setGerando(false)
      }
    })()
    return () => {
      ativo = false
      if (urlRef.current) {
        URL.revokeObjectURL(urlRef.current)
        urlRef.current = null
      }
      docRef.current = null
    }
  }, [open, registro])

  function baixar() {
    if (!registro || !docRef.current) return
    baixarPdfTermometro(montarDadosPdf(registro))
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Visualizar PDF</DialogTitle>
          <DialogDescription>
            Relatório de {registro?.nome || 'participante'} — igual ao que a pessoa recebeu.
          </DialogDescription>
        </DialogHeader>

        <div className="relative mt-4 overflow-hidden rounded-md border bg-muted/40">
          {gerando && (
            <div
              className="absolute inset-0 flex items-center justify-center gap-2 text-sm text-muted-foreground"
              role="status"
            >
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
              Gerando o PDF…
            </div>
          )}
          {!gerando && url && (
            <iframe
              src={url}
              title={'Relatório PDF de ' + (registro?.nome || 'participante')}
              className="h-[60dvh] w-full"
            />
          )}
          {!gerando && !url && (
            <div className="flex h-40 items-center justify-center text-sm text-destructive">
              Não foi possível gerar o PDF desta resposta. Tente novamente.
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Fechar
          </Button>
          <Button
            onClick={baixar}
            disabled={gerando || !docRef.current}
            style={{ background: TL_NAVY }}
            className="text-white hover:opacity-90"
          >
            Baixar PDF
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
