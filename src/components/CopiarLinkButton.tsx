// Botão "Copiar link" para diagnóstico/SaaS com tela pública de resposta.
// Copia o endereço público absoluto para a área de transferência, com
// feedback visual "Copiado!" e fallback para document.execCommand.
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Check, Copy, Link2 } from 'lucide-react'

interface Props {
  /** caminho público da tela, ex.: '/disc' — vira URL absoluta da origem atual */
  caminho: string
  label?: string
  variant?: 'outline' | 'ghost' | 'default' | 'secondary'
  size?: 'sm' | 'default' | 'xs' | 'icon'
  className?: string
}

export function CopiarLinkButton({
  caminho,
  label = 'Copiar link',
  variant = 'outline',
  size = 'sm',
  className = '',
}: Props) {
  const [copiado, setCopiado] = useState(false)

  const url = `${window.location.origin}${caminho}`

  const copiar = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url)
      } else {
        const ta = document.createElement('textarea')
        ta.value = url
        ta.style.position = 'fixed'
        ta.style.opacity = '0'
        document.body.appendChild(ta)
        ta.select()
        document.execCommand('copy')
        document.body.removeChild(ta)
      }
      setCopiado(true)
      window.setTimeout(() => setCopiado(false), 2000)
    } catch {
      window.prompt('Copie o link:', url)
    }
  }

  return (
    <Button
      type="button"
      variant={copiado ? 'default' : variant}
      size={size}
      className={className}
      onClick={copiar}
      title={url}
      aria-label={`${label} — ${url}`}
    >
      {copiado ? <Check className="w-4 h-4 mr-1.5" /> : <Copy className="w-4 h-4 mr-1.5" />}
      {copiado ? 'Copiado!' : label}
      {!copiado && <Link2 className="w-3 h-3 ml-1.5 opacity-50" />}
    </Button>
  )
}
