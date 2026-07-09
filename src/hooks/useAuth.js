import { useCallback, useEffect, useState } from 'react'
import { getSupabase, supabaseConfigurado } from '../lib/supabaseClient'

// Hook de autenticação.
//
// No modo local (sem Supabase): sempre "autenticado" como usuário demo local,
// pois não há backend para proteger — a Secretaria usa localStorage mesmo.
// No modo Supabase: monitora a sessão real (e-mail + senha).
//
// Retorna:
//   { usuario, carregando, entrar, sair, erro, configurado }
export function useAuth() {
  const [usuario, setUsuario] = useState(null)
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState(null)

  useEffect(() => {
    if (!supabaseConfigurado) {
      setUsuario({ email: 'modo-local', id: 'local' })
      setCarregando(false)
      return
    }

    let ativo = true
    let unsub = null

    ;(async () => {
      const supabase = await getSupabase()
      if (!ativo) return

      // Recupera sessão existente.
      const { data } = await supabase.auth.getSession()
      if (!ativo) return
      setUsuario(data.session?.user || null)
      setCarregando(false)

      // Escuta mudanças de auth.
      const sub = supabase.auth.onAuthStateChange((_event, session) => {
        setUsuario(session?.user || null)
      })
      unsub = () => sub.subscription.unsubscribe()
    })()

    return () => {
      ativo = false
      if (unsub) unsub()
    }
  }, [])

  const entrar = useCallback(async (email, senha) => {
    setErro(null)
    if (!supabaseConfigurado) {
      setUsuario({ email: email || 'modo-local', id: 'local' })
      return
    }
    const supabase = await getSupabase()
    const { error } = await supabase.auth.signInWithPassword({ email, senha })
    if (error) {
      setErro('E-mail ou senha inválidos.')
      throw error
    }
  }, [])

  const sair = useCallback(async () => {
    if (!supabaseConfigurado) {
      setUsuario(null)
      return
    }
    const supabase = await getSupabase()
    await supabase.auth.signOut()
    setUsuario(null)
  }, [])

  return {
    usuario,
    carregando,
    erro,
    entrar,
    sair,
    configurado: supabaseConfigurado,
  }
}
