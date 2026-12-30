// Logo oficial do Termômetro da Liderança — SVG inline recriado a partir
// da arte enviada: termômetro com contorno azul-marinho, bulbo e seta em
// laranja, marcas de escala à direita, texto "TERMÔMETRO DA" espaçado e
// "LIDERANÇA" extra-bold com linha laranja por baixo.
import { TL_NAVY, TL_ORANGE } from '@/lib/termometro-data'

interface Props {
  /** Altura em px do bloco de texto; o ícone acompanha a proporção. */
  size?: number
  className?: string
}

export function LogoTermometro({ size = 48, className }: Props) {
  return (
    <span
      className={className}
      role="img"
      aria-label="Termômetro da Liderança"
      style={{ display: 'inline-flex', alignItems: 'center', gap: size * 0.42 }}
    >
      {/* Ícone do termômetro */}
      <svg
        width={size * 0.82}
        height={size * 1.64}
        viewBox="0 0 90 180"
        aria-hidden="true"
        style={{ display: 'block', flexShrink: 0 }}
      >
        {/* contorno externo do tubo */}
        <path
          d="M18 22 a27 27 0 0 1 54 0 v110 a27 27 0 1 1 -54 0 Z"
          fill="none"
          stroke={TL_NAVY}
          strokeWidth="11"
        />
        {/* bulbo interno */}
        <circle cx="45" cy="146" r="17" fill={TL_ORANGE} />
        {/* seta subindo pelo interior do tubo */}
        <path d="M45 62 L60 40 L45 18 L30 40 Z" fill={TL_ORANGE} />
        <rect x="40" y="34" width="10" height="98" fill={TL_ORANGE} />
        {/* marcas de escala à direita */}
        <g stroke={TL_NAVY} strokeWidth="7" strokeLinecap="round">
          <line x1="78" y1="62" x2="87" y2="62" />
          <line x1="78" y1="84" x2="87" y2="84" />
          <line x1="78" y1="106" x2="87" y2="106" />
        </g>
      </svg>

      {/* Bloco de texto */}
      <span style={{ display: 'block' }}>
        <span
          style={{
            display: 'block',
            color: TL_NAVY,
            fontWeight: 500,
            letterSpacing: '0.32em',
            fontSize: size * 0.24,
            lineHeight: 1.2,
            whiteSpace: 'nowrap',
          }}
        >
          TERMÔMETRO DA
        </span>
        <span
          style={{
            display: 'block',
            color: TL_NAVY,
            fontWeight: 800,
            letterSpacing: '0.01em',
            fontSize: size * 0.62,
            lineHeight: 1.05,
            whiteSpace: 'nowrap',
          }}
        >
          LIDERANÇA
        </span>
        <span
          style={{
            display: 'block',
            height: Math.max(2, size * 0.045),
            background: TL_ORANGE,
            marginTop: size * 0.1,
          }}
        />
      </span>
    </span>
  )
}

export default LogoTermometro
