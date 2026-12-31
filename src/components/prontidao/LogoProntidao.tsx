// Logo do diagnóstico "Prontidão da Equipe" — SVG inline no padrão da
// LogoTermometro: símbolo de equipe (três pessoas sob um check) em navy
// #16265C com destaque laranja #E85A2A, texto "PRONTIDÃO DA" + "EQUIPE".
import { PR_NAVY, PR_ORANGE } from '@/lib/prontidao-data'

interface Props {
  size?: number
  className?: string
}

export function LogoProntidao({ size = 48, className }: Props) {
  return (
    <span
      className={className}
      role="img"
      aria-label="Prontidão da Equipe"
      style={{ display: 'inline-flex', alignItems: 'center', gap: size * 0.42 }}
    >
      {/* Ícone: escudo com check (equipe pronta) */}
      <svg
        width={size * 1.05}
        height={size * 1.25}
        viewBox="0 0 100 120"
        aria-hidden="true"
        style={{ display: 'block', flexShrink: 0 }}
      >
        {/* contorno do escudo */}
        <path
          d="M50 8 L88 22 V58 C88 86 72 104 50 112 C28 104 12 86 12 58 V22 Z"
          fill="none"
          stroke={PR_NAVY}
          strokeWidth="9"
          strokeLinejoin="round"
        />
        {/* check laranja */}
        <path
          d="M32 58 L45 72 L70 42"
          fill="none"
          stroke={PR_ORANGE}
          strokeWidth="11"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* três marcas — a equipe */}
        <g fill={PR_NAVY}>
          <circle cx="50" cy="22" r="5" opacity="0.55" />
        </g>
      </svg>

      {/* Bloco de texto */}
      <span style={{ display: 'block' }}>
        <span
          style={{
            display: 'block',
            color: PR_NAVY,
            fontWeight: 500,
            letterSpacing: '0.32em',
            fontSize: size * 0.24,
            lineHeight: 1.2,
            whiteSpace: 'nowrap',
          }}
        >
          PRONTIDÃO DA
        </span>
        <span
          style={{
            display: 'block',
            color: PR_NAVY,
            fontWeight: 800,
            letterSpacing: '0.01em',
            fontSize: size * 0.62,
            lineHeight: 1.05,
            whiteSpace: 'nowrap',
          }}
        >
          EQUIPE
        </span>
        <span
          style={{
            display: 'block',
            height: Math.max(2, size * 0.045),
            background: PR_ORANGE,
            marginTop: size * 0.1,
          }}
        />
      </span>
    </span>
  )
}

export default LogoProntidao
