// SFM | Admin: página contêiner. Carrega estado (regras, ofertas, parceiros,
// links, solicitações, vendas, comissões, lotes, extrato), persiste no
// PocketBase e distribui para as seções. Exporta/importa JSON.
import { useCallback, useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { toast } from '@/hooks/use-toast'
import pb from '@/lib/pocketbase/client'
import { SFM_COLECOES, type SfmEstado } from '@/lib/sfm'
import { sfmAtualizarCarencias, sfmEstadoVazio } from '@/lib/sfm-estado'
import { sfmCarregarEstado, sfmSalvarRegistro } from '@/services/sfm'
import { SfmPainelAdmin, SfmLinks } from '@/components/sfm/SfmLinksPainel'
import { SfmOfertasAdmin, SfmRegras } from '@/components/sfm/SfmOfertasRegras'
import { SfmParceiros } from '@/components/sfm/SfmParceiros'
import { SfmSolicitacoes } from '@/components/sfm/SfmSolicitacoes'
import { SfmVendas, SfmComissoes, SfmPagamentos } from '@/components/sfm/SfmVendasComissoes'

const ABAS = [
  'Painel',
  'Ofertas',
  'Parceiros',
  'Links',
  'Solicitações',
  'Vendas',
  'Comissões',
  'Pagamentos',
  'Regras',
]

export function SfmAdminPage() {
  const [estado, setEstado] = useState<SfmEstado>(() => sfmEstadoVazio())
  const [carregando, setCarregando] = useState(true)
  const [aba, setAba] = useState('Painel')
  const regrasIdRef = useRef('')

  useEffect(() => {
    sfmCarregarEstado()
      .then(({ estado: carregado, refs }) => {
        regrasIdRef.current = refs.regrasId || ''
        setEstado(carregado)
      })
      .catch(() =>
        toast({ title: 'Não foi possível carregar os dados do programa.', variant: 'destructive' }),
      )
      .finally(() => setCarregando(false))
  }, [])

  const persistir = useCallback(async (novo: SfmEstado, msg: string) => {
    setEstado(novo)
    try {
      const listas: (keyof SfmEstado)[] = [
        'ofertas',
        'parceiros',
        'links',
        'solicitacoes',
        'vendas',
        'comissoes',
        'lotes',
        'extrato',
      ]
      for (const lista of listas) {
        const itens = novo[lista] as { id: string; created?: string }[]
        for (const item of itens) {
          await sfmSalvarRegistro(SFM_COLECOES[lista], item)
        }
      }
      // Regras: registro único (o mesmo registro carregado do servidor).
      const regrasId = await sfmSalvarRegistro(SFM_COLECOES.regras, {
        ...novo.regras,
        id: regrasIdRef.current || undefined,
      })
      regrasIdRef.current = regrasId
      toast({ title: msg })
    } catch (e) {
      toast({
        title: 'Erro ao salvar no servidor: ' + (e instanceof Error ? e.message : String(e)),
        variant: 'destructive',
      })
    }
  }, [])

  // Transições derivadas: link vencido e comissão saindo da carência.
  useEffect(() => {
    if (carregando) return
    const atualizado = sfmAtualizarCarencias(estado)
    if (atualizado !== estado) setEstado(atualizado)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [carregando])

  const autor = pb.authStore.record?.name || pb.authStore.record?.email || 'Gestão'

  async function persistirSolicitacao(opts: {
    solicitacao?: import('@/lib/sfm').SfmSolicitacao
    estado?: SfmEstado
    msg: string
  }) {
    let novo = opts.estado || estado
    if (opts.solicitacao) {
      novo = {
        ...novo,
        solicitacoes: novo.solicitacoes.some((s) => s.id === opts.solicitacao!.id)
          ? novo.solicitacoes.map((s) => (s.id === opts.solicitacao!.id ? opts.solicitacao! : s))
          : [opts.solicitacao!, ...novo.solicitacoes],
      }
    }
    await persistir(novo, opts.msg)
  }

  function exportar() {
    const blob = new Blob([JSON.stringify(estado, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = 'sfm-programa-' + new Date().toISOString().slice(0, 10) + '.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 500)
    toast({ title: 'Arquivo JSON exportado.' })
  }

  function importar(file: File) {
    const reader = new FileReader()
    reader.onload = async () => {
      try {
        const obj = JSON.parse(String(reader.result))
        if (
          !obj ||
          typeof obj !== 'object' ||
          !Array.isArray(obj.ofertas) ||
          !Array.isArray(obj.parceiros)
        ) {
          throw new Error('estrutura inválida')
        }
        if (!window.confirm('A importação substitui todos os dados atuais. Confirmar?')) return
        await persistir({ ...sfmEstadoVazio(), ...obj }, 'Dados importados com sucesso.')
      } catch {
        toast({ title: 'Arquivo JSON inválido.', variant: 'destructive' })
      }
    }
    reader.readAsText(file)
  }

  if (carregando) {
    return (
      <div className="py-16 text-center text-sm text-muted-foreground">
        Carregando o programa...
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: '#6b5427' }}>
            Gestão do Programa Parceiro
          </p>
          <h1 className="text-2xl font-bold" style={{ color: '#0f2740' }}>
            Programa de Parceiros
          </h1>
          <p className="text-sm text-muted-foreground">
            Back-office de indicação e venda de cursos, mentorias e in company.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={exportar}>
            Exportar dados (JSON)
          </Button>
          <label className="inline-flex">
            <input
              type="file"
              accept="application/json,.json"
              hidden
              onChange={(e) => {
                if (e.target.files?.[0]) importar(e.target.files[0])
                e.target.value = ''
              }}
            />
            <Button variant="outline" size="sm" asChild>
              <span tabIndex={-1}>Importar dados</span>
            </Button>
          </label>
        </div>
      </div>

      <Tabs value={aba} onValueChange={setAba}>
        <TabsList className="flex-wrap h-auto">
          {ABAS.map((a) => (
            <TabsTrigger key={a} value={a}>
              {a}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <Card>
        <CardContent className="pt-4">
          {aba === 'Painel' && (
            <SfmPainelAdmin estado={estado} onIrParaSolicitacoes={() => setAba('Solicitações')} />
          )}
          {aba === 'Ofertas' && <SfmOfertasAdmin estado={estado} onSave={persistir} />}
          {aba === 'Parceiros' && (
            <SfmParceiros
              parceiros={estado.parceiros}
              comissoes={estado.comissoes}
              vendas={estado.vendas}
              onSave={(p) => {
                const existe = estado.parceiros.some((x) => x.id === p.id)
                const id =
                  p.id || 'pa-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
                void persistir(
                  {
                    ...estado,
                    parceiros: existe
                      ? estado.parceiros.map((x) => (x.id === id ? { ...p, id } : x))
                      : [...estado.parceiros, { ...p, id }],
                  },
                  'Parceiro salvo.',
                )
              }}
              onExcluir={(idExcluir) => {
                void persistir(
                  { ...estado, parceiros: estado.parceiros.filter((x) => x.id !== idExcluir) },
                  'Parceiro excluído.',
                )
              }}
            />
          )}
          {aba === 'Links' && <SfmLinks estado={estado} onSave={persistir} />}
          {aba === 'Solicitações' && (
            <SfmSolicitacoes estado={estado} autor={autor} onPersistir={persistirSolicitacao} />
          )}
          {aba === 'Vendas' && <SfmVendas estado={estado} onSave={persistir} />}
          {aba === 'Comissões' && <SfmComissoes estado={estado} onSave={persistir} />}
          {aba === 'Pagamentos' && <SfmPagamentos estado={estado} onSave={persistir} />}
          {aba === 'Regras' && <SfmRegras estado={estado} onSave={persistir} />}
        </CardContent>
      </Card>
    </div>
  )
}
