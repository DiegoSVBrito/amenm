import { useState } from 'react'
import Botao from './Botao'

// Tela de login para a Secretaria (apenas no modo Supabase).
// No modo local, LoginGate não mostra esta tela.
//
// Props:
//   onEntrar  async (email, senha) => void
//   erro      string | null
export default function Login({ onEntrar, erro }) {
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [enviando, setEnviando] = useState(false)

  const submeter = async (e) => {
    e.preventDefault()
    if (!email.trim() || !senha) return
    setEnviando(true)
    try {
      await onEntrar(email.trim(), senha)
    } catch {
      /* erro tratado no hook */
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="flex min-h-[60vh] items-center justify-center px-4">
      <div className="card-base w-full max-w-sm p-6">
        <div className="mb-4 text-center">
          <span className="text-3xl" aria-hidden="true">🔐</span>
          <h1 className="mt-2 text-lg font-bold text-gray-800">Acesso restrito</h1>
          <p className="mt-1 text-sm text-gray-500">
            A Secretaria é acessível apenas à liderança. Faça login para continuar.
          </p>
        </div>

        <form onSubmit={submeter} className="flex flex-col gap-3" noValidate>
          <div>
            <label className="label-base" htmlFor="email">E-mail</label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              required
              className="input-base"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="lider@amenm.org"
            />
          </div>
          <div>
            <label className="label-base" htmlFor="senha">Senha</label>
            <input
              id="senha"
              type="password"
              autoComplete="current-password"
              required
              className="input-base"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              placeholder="••••••••"
            />
          </div>

          {erro && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
              {erro}
            </p>
          )}

          <Botao tipo="submit" variante="primario" className="w-full" disabled={enviando}>
            {enviando ? 'Entrando...' : 'Entrar'}
          </Botao>
        </form>

        <p className="mt-4 text-center text-xs text-gray-400">
          Os usuários são cadastrados pelo painel do Supabase.
        </p>
      </div>
    </div>
  )
}
