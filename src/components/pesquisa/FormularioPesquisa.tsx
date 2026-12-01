import PesquisaSatisfacaoForm from '@/pages/PesquisaSatisfacao'

/**
 * Formulário público da pesquisa de satisfação do contratante.
 * Em modoPrevisualizacao (aba Formulário do admin) a gravação é bloqueada:
 * nada é enviado ao banco — é apenas demonstração da navegação.
 */
export default function FormularioPesquisa({
  modoPrevisualizacao = false,
}: {
  modoPrevisualizacao?: boolean
}) {
  return <PesquisaSatisfacaoForm modoPrevisualizacao={modoPrevisualizacao} />
}
