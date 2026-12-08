import { useState } from 'react'
import pb from '@/lib/pocketbase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { CheckCircle2, Loader2, AlertCircle } from 'lucide-react'

const INTERESSES = [
  { value: 'livro', label: 'Livro' },
  { value: 'palestra', label: 'Palestra' },
  { value: 'treinamento', label: 'Treinamento' },
  { value: 'mentoria', label: 'Mentoria' },
  { value: 'consultoria', label: 'Consultoria' },
] as const

type Interesse = (typeof INTERESSES)[number]['value']

export default function CaptacaoPublica() {
  const [enviando, setEnviando] = useState(false)
  const [sucesso, setSucesso] = useState(false)
  const [erro, setErro] = useState('')
  const [form, setForm] = useState({
    nome: '',
    empresa: '',
    email: '',
    whatsapp: '',
    interesse: '' as Interesse | '',
    mensagem: '',
    consentimento: false,
  })

  const set = (campo: string, valor: string | boolean) => setForm((f) => ({ ...f, [campo]: valor }))

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setErro('')
    if (!form.nome.trim()) return setErro('Informe seu nome.')
    if (!form.email.trim()) return setErro('Informe seu e-mail.')
    if (!form.interesse) return setErro('Selecione o seu interesse.')
    if (!form.consentimento)
      return setErro('É necessário aceitar o contato para enviar o formulário.')
    setEnviando(true)
    try {
      await pb.send('/backend/v1/captacao', {
        method: 'POST',
        body: JSON.stringify({
          nome: form.nome,
          empresa: form.empresa,
          email: form.email,
          whatsapp: form.whatsapp,
          interesse: form.interesse,
          mensagem: form.mensagem,
          consentimento: form.consentimento,
        }),
      })
      setSucesso(true)
    } catch (err: any) {
      // O backend devolve { error: '...' }; o PocketBase o expõe em response.data
      const resposta = err?.response
      setErro(
        resposta?.error ||
          resposta?.data?.error ||
          resposta?.message ||
          'Não foi possível enviar. Tente novamente.',
      )
    } finally {
      setEnviando(false)
    }
  }

  if (sucesso) {
    return (
      <div className="min-h-dvh bg-background flex items-center justify-center p-4">
        <Card className="w-full max-w-md text-center">
          <CardHeader>
            <CheckCircle2 className="w-12 h-12 text-green-600 mx-auto" aria-hidden="true" />
            <CardTitle className="text-2xl mt-2">Recebemos seu contato!</CardTitle>
            <CardDescription>
              Obrigado, {form.nome.split(' ')[0]}. Em breve nossa equipe entrará em contato pelo
              e-mail ou WhatsApp informado.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-dvh bg-muted/30 flex items-center justify-center p-4">
      <Card className="w-full max-w-lg">
        <CardHeader>
          <CardTitle className="text-2xl">Fale com a gente</CardTitle>
          <CardDescription>
            Preencha o formulário e receba o material ou o contato da equipe de Flávio Moura.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="nome">
                Nome <span aria-hidden="true">*</span>
              </Label>
              <Input
                id="nome"
                name="nome"
                autoComplete="name"
                value={form.nome}
                onChange={(e) => set('nome', e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="empresa">Empresa (opcional)</Label>
              <Input
                id="empresa"
                name="empresa"
                autoComplete="organization"
                value={form.empresa}
                onChange={(e) => set('empresa', e.target.value)}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="email">
                  E-mail <span aria-hidden="true">*</span>
                </Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  spellCheck={false}
                  value={form.email}
                  onChange={(e) => set('email', e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="whatsapp">WhatsApp (opcional)</Label>
                <Input
                  id="whatsapp"
                  name="whatsapp"
                  type="tel"
                  autoComplete="tel-national"
                  inputMode="tel"
                  placeholder="(00) 00000-0000"
                  value={form.whatsapp}
                  onChange={(e) => set('whatsapp', e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>
                Seu interesse <span aria-hidden="true">*</span>
              </Label>
              <Select value={form.interesse} onValueChange={(v) => set('interesse', v)}>
                <SelectTrigger aria-label="Seu interesse">
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  {INTERESSES.map((i) => (
                    <SelectItem key={i.value} value={i.value}>
                      {i.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="mensagem">Mensagem (opcional)</Label>
              <Textarea
                id="mensagem"
                name="mensagem"
                value={form.mensagem}
                onChange={(e) => set('mensagem', e.target.value)}
                className="[field-sizing:content] max-h-60"
              />
            </div>
            <div className="flex items-start gap-2">
              <Checkbox
                id="consentimento"
                checked={form.consentimento}
                onCheckedChange={(v) => set('consentimento', !!v)}
                required
              />
              <Label htmlFor="consentimento" className="font-normal leading-snug">
                Autorizo o contato por e-mail ou WhatsApp sobre livros, palestras, mentorias e
                consultorias. (LGPD)
              </Label>
            </div>
            {erro && (
              <p className="text-sm text-destructive flex items-center gap-1.5" role="alert">
                <AlertCircle className="w-4 h-4" aria-hidden="true" /> {erro}
              </p>
            )}
            <Button type="submit" className="w-full" aria-disabled={enviando}>
              {enviando ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" aria-hidden="true" />
                  Enviando…
                </>
              ) : (
                'Enviar contato'
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
