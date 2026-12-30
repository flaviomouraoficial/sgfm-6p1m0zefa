// Relatório de impressão do Termômetro da Liderança.
// O main.css deste projeto esconde TUDO na impressão (body * { visibility: hidden })
// e só revela nós marcados com .print:block — por isso este componente existe:
// ele é o único conteúdo visível quando o usuário clica em Imprimir / Salvar como PDF,
// montado com os MESMOS dados do resultado da tela (nunca captura de DOM).
import {
  TL_NAVY,
  TL_ORANGE,
  TL_NAVY_SUAVE,
  PREP_STATEMENTS,
  contextComments,
  prepBand,
  prepScore,
  segmentParagraph,
} from '@/lib/termometro-data'
import type { Scores } from '@/lib/termometro-data'
import LogoTermometro from '@/components/LogoTermometro'

export interface TermometroPrintProps {
  nome: string
  email: string
  whatsapp: string
  segmento: string
  dataISO: string
  scores: Scores
  preparando: boolean
  prep: Record<string, number>
  abertas: { desafio: string; decisao: string; noventa: string }
  ctx: Record<string, string>
}

function ImpressoBullets({
  itens,
  vazio,
  comAcao,
}: {
  itens: { bloco: string; text: string; score: number; action?: string | null }[]
  vazio: string
  comAcao?: boolean
}) {
  if (!itens.length) return <li className="text-[11px] text-gray-500">{vazio}</li>
  return (
    <>
      {itens.map((it, i) => (
        <li key={i} className="text-[11px] leading-snug mb-1.5">
          <span style={{ color: TL_NAVY }} className="font-bold">
            {it.bloco}:{' '}
          </span>
          {it.text} (nota {it.score})
          {comAcao && it.action && (
            <div className="text-[10px] italic text-gray-600">
              Ação das próximas duas semanas: {it.action}
            </div>
          )}
        </li>
      ))}
    </>
  )
}

export function TermometroPrint({
  nome,
  email,
  whatsapp,
  segmento,
  dataISO,
  scores,
  preparando,
  prep,
  abertas,
  ctx,
}: TermometroPrintProps) {
  const fortes = scores.items
    .filter((i) => i.score >= 4)
    .sort((a, b) => b.score - a.score)
    .slice(0, 8)
  const gaps = scores.items
    .filter((i) => i.score <= 2)
    .sort((a, b) => a.score - b.score)
    .slice(0, 8)
  const ps = prepScore(prep)

  return (
    <div
      id="termometro-print"
      className="hidden print:block print:bg-white bg-white text-gray-900"
      style={{ fontFamily: 'Arial, Helvetica, sans-serif', color: '#1a1a1a' }}
    >
      <style type="text/css" media="print">
        {`
          @page { size: A4; margin: 12mm 14mm; }
          #termometro-print {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            padding: 0 !important;
            background: #ffffff !important;
          }
          #termometro-print * {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .tl-card { page-break-inside: avoid; break-inside: avoid; }
        `}
      </style>

      {/* Cabeçalho navy com a logo */}
      <div
        className="flex items-center gap-4 px-6 py-4"
        style={{ background: TL_NAVY, color: '#fff' }}
      >
        <div className="bg-white rounded-md px-3 py-2" style={{ color: TL_NAVY }}>
          <LogoTermometro size={30} />
        </div>
        <div>
          <div className="text-sm font-bold tracking-wide">TERMÔMETRO DA LIDERANÇA</div>
          <div className="text-[10px] opacity-80">
            Diagnóstico individual de prática de liderança
          </div>
        </div>
        <div className="ml-auto text-[10px]">
          {new Date(dataISO).toLocaleDateString('pt-BR', {
            day: '2-digit',
            month: 'long',
            year: 'numeric',
          })}
        </div>
      </div>

      <div className="px-6 py-5">
        {/* Identificação */}
        <div className="mb-4">
          <div className="text-base font-bold" style={{ color: TL_NAVY }}>
            {nome || 'Participante'}
          </div>
          <div className="text-[10px] text-gray-600">
            {[email, whatsapp, segmento].filter(Boolean).join('  •  ')}
          </div>
        </div>

        {/* Faixa de pontuação */}
        <div
          className="flex items-center gap-6 rounded-lg px-6 py-4 mb-5"
          style={{ background: TL_NAVY_SUAVE }}
        >
          <div>
            <div className="text-[9px] font-bold text-gray-600 tracking-wide">PONTUAÇÃO GERAL</div>
            <div className="text-4xl font-extrabold leading-tight" style={{ color: TL_NAVY }}>
              {scores.overall}
            </div>
            <div className="text-[9px] text-gray-600">de 0 a 100</div>
          </div>
          <div className="w-px self-stretch bg-gray-300" aria-hidden="true" />
          <div>
            <div className="text-base font-bold" style={{ color: TL_ORANGE }}>
              {scores.band.name}
            </div>
            <div className="text-[10px] text-gray-700 max-w-[380px]">{scores.band.text}</div>
          </div>
        </div>

        {/* Pontuação por bloco */}
        <h3 className="text-sm font-bold mb-2" style={{ color: TL_NAVY }}>
          Pontuação por bloco
        </h3>
        <div className="mb-4">
          {scores.blockScores.map((b) => (
            <div key={b.name} className="tl-card mb-2">
              <div className="flex justify-between text-[11px] font-semibold">
                <span>{b.name}</span>
                <span style={{ color: TL_NAVY }}>{b.pct}%</span>
              </div>
              <div className="h-2 rounded-full bg-gray-200 overflow-hidden mb-1.5">
                <div
                  className="h-full rounded-full"
                  style={{ width: b.pct + '%', background: TL_ORANGE }}
                />
              </div>
            </div>
          ))}
        </div>

        {/* Pontos fortes */}
        <h3 className="text-sm font-bold mb-1.5" style={{ color: TL_NAVY }}>
          Pontos fortes
        </h3>
        <ul className="list-disc pl-5 mb-4">
          <ImpressoBullets itens={fortes} vazio="Ainda não há afirmações com nota 4 ou 5." />
        </ul>

        {/* Gaps */}
        <h3 className="text-sm font-bold mb-1.5" style={{ color: TL_NAVY }}>
          Gaps a desenvolver
        </h3>
        <ul className="list-disc pl-5 mb-4">
          <ImpressoBullets
            itens={gaps}
            vazio="Nenhum gap com nota 1 ou 2. Continue monitorando os blocos com nota 3."
            comAcao
          />
        </ul>

        {/* Contexto */}
        <h3 className="text-sm font-bold mb-1.5" style={{ color: TL_NAVY }}>
          Leitura do seu contexto
        </h3>
        <ul className="list-disc pl-5 mb-4">
          {contextComments(ctx).map((t, i) => (
            <li key={i} className="text-[11px] leading-snug">
              {t}
            </li>
          ))}
        </ul>

        {/* Segmento */}
        <h3 className="text-sm font-bold mb-1.5" style={{ color: TL_NAVY }}>
          Leitura do seu segmento
        </h3>
        <p className="text-[11px] leading-snug mb-4">{segmentParagraph(segmento)}</p>

        {/* Bloco 6 */}
        {preparando && (
          <div className="tl-card mb-4">
            <h3 className="text-sm font-bold mb-1" style={{ color: TL_NAVY }}>
              Bloco 6, Preparação para liderar
            </h3>
            <p className="text-[10px] italic text-gray-600 mb-2">
              Este bloco mede a preparação, não o exercício da liderança. Ele não entra na pontuação
              geral.
            </p>
            <div className="flex justify-between text-[11px] font-semibold">
              <span>Nota de preparação</span>
              <span style={{ color: TL_NAVY }}>{ps}%</span>
            </div>
            <div className="h-2 rounded-full bg-gray-200 overflow-hidden mb-1.5">
              <div
                className="h-full rounded-full"
                style={{ width: ps + '%', background: TL_ORANGE }}
              />
            </div>
            <div className="text-[10px] text-gray-600 mb-2">{prepBand(prep)}</div>
            <h4 className="text-[11px] font-bold" style={{ color: TL_NAVY }}>
              Pontos fortes (preparação)
            </h4>
            <ul className="list-disc pl-5 mb-2">
              {(() => {
                const st = PREP_STATEMENTS.map((t, i) => ({ t, v: prep[String(i)] }))
                  .filter((x) => x.v !== undefined && x.v >= 4)
                  .sort((a, b) => (b.v as number) - (a.v as number))
                if (!st.length)
                  return (
                    <li className="text-[11px] text-gray-500">
                      Nenhuma afirmação com nota 4 ou 5.
                    </li>
                  )
                return st.map((x, i) => (
                  <li key={i} className="text-[11px]">
                    {x.t} (nota {x.v})
                  </li>
                ))
              })()}
            </ul>
            <h4 className="text-[11px] font-bold" style={{ color: TL_NAVY }}>
              Gaps a desenvolver (preparação)
            </h4>
            <ul className="list-disc pl-5">
              {(() => {
                const gp = PREP_STATEMENTS.map((t, i) => ({ t, v: prep[String(i)] }))
                  .filter((x) => x.v !== undefined && x.v <= 2)
                  .sort((a, b) => (a.v as number) - (b.v as number))
                if (!gp.length)
                  return (
                    <li className="text-[11px] text-gray-500">
                      Nenhum gap com nota 1 ou 2 neste bloco.
                    </li>
                  )
                return gp.map((x, i) => (
                  <li key={i} className="text-[11px]">
                    {x.t} (nota {x.v})
                  </li>
                ))
              })()}
            </ul>
          </div>
        )}

        {/* Respostas abertas */}
        {(abertas.desafio || abertas.decisao || abertas.noventa) && (
          <div className="mb-4">
            <h3 className="text-sm font-bold mb-1.5" style={{ color: TL_NAVY }}>
              Suas respostas abertas
            </h3>
            {abertas.desafio && (
              <>
                <div className="text-[10px] font-bold" style={{ color: TL_NAVY }}>
                  Maior desafio de liderança hoje
                </div>
                <p className="text-[11px] mb-1.5">{abertas.desafio}</p>
              </>
            )}
            {abertas.decisao && (
              <>
                <div className="text-[10px] font-bold" style={{ color: TL_NAVY }}>
                  Decisão difícil recente
                </div>
                <p className="text-[11px] mb-1.5">{abertas.decisao}</p>
              </>
            )}
            {abertas.noventa && (
              <>
                <div className="text-[10px] font-bold" style={{ color: TL_NAVY }}>
                  Foco dos próximos 90 dias
                </div>
                <p className="text-[11px]">{abertas.noventa}</p>
              </>
            )}
          </div>
        )}

        {/* Rodapé */}
        <div className="border-t pt-2 mt-5 text-[9px] text-gray-600">
          Termômetro da Liderança • por Flávio • Convite: (43) 99629-1060 • https://docs.adapta.org
        </div>
        <p className="text-[9px] text-gray-600 mt-1">
          Falar sobre o meu diagnóstico no WhatsApp: https://wa.me/5543996291060
        </p>
      </div>
    </div>
  )
}

export default TermometroPrint
