// Lê as variáveis de ambiente injetadas pelo Vite.
const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

// Flag síncrona: o Supabase está configurado? Disponível imediatamente para a
// UI decidir o modo (local vs online) sem esperar carregar a lib pesada.
export const supabaseConfigurado = Boolean(url && anonKey)

// Helper para o front saber em que modo está.
export const MODO = supabaseConfigurado ? 'supabase' : 'local'

// ============================================================================
// Cliente singleton CRIADO DE FORMA LAZY.
//
// O @supabase/supabase-js é pesado (~225KB). Em vez de importá-lo no topo do
// módulo (que vai parar no bundle inicial), criamos o cliente só quando alguém
// pede via getSupabase(). Assim, no modo local (sem .env) a lib nunca carrega;
// no modo online, carrega só quando o usuário interage (abre escala/secretaria).
// ============================================================================

let clienteCache = null
let promiseCriacao = null

// Retorna o cliente Supabase (criando se necessário). Retorna null se não
// configurado. É assíncrono porque o import() da lib é dinâmico.
export async function getSupabase() {
  if (!supabaseConfigurado) return null
  if (clienteCache) return clienteCache
  if (promiseCriacao) return promiseCriacao

  promiseCriacao = import('@supabase/supabase-js').then(({ createClient }) => {
    clienteCache = createClient(url, anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
    return clienteCache
  })
  return promiseCriacao
}

// Acesso síncrono ao cliente (para uso em módulos que já garantiram que ele
// foi inicializado). Retorna null se ainda não criado — prefira getSupabase().
export function getSupabaseSync() {
  return clienteCache
}
