import { getSupabase, supabaseConfigurado } from '../lib/supabaseClient'
import { TODAS_FUNCOES } from '../data/categorias'

// ============================================================================
// Servico de Escalas e Atribuicoes.
//
// Modo duplo:
//   - Se supabaseConfigurado: usa Supabase (Postgres + Realtime).
//   - Caso contrario: usa localStorage (fallback, escala local/ilhada).
//
// As funcoes sao assincronas e retornam Promises, MESMO no modo local, para
// que o hook useEscala consuma os dois modos da mesma forma.
// ============================================================================

const CHAVE_LOCAL = 'amenm:escala-local'

// --- Helpers de modo local ---

function lerLocal() {
  try {
    const raw = localStorage.getItem(CHAVE_LOCAL)
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

function gravarLocal(escala) {
  try {
    localStorage.setItem(CHAVE_LOCAL, JSON.stringify(escala))
  } catch (e) {
    console.warn('Falha ao gravar escala local:', e)
  }
}

// ============================================================================
// API PUBLICA
// ============================================================================

export async function listarEscalas() {
  if (!supabaseConfigurado) {
    return [{ id: 'local', data: null, status: 'aberta', observacoes: '' }]
  }
  const supabase = await getSupabase()
  const { data, error } = await supabase
    .from('escalas')
    .select('id, data, status, observacoes')
    .order('data', { ascending: false })
  if (error) throw error
  return data
}

export async function garantirEscala(dataISO) {
  if (!supabaseConfigurado) {
    return { id: 'local', data: dataISO }
  }
  const supabase = await getSupabase()
  const { data: escala, error } = await supabase
    .from('escalas')
    .upsert({ data: dataISO, status: 'aberta' }, { onConflict: 'data' })
    .select('id, data, status, observacoes')
    .single()
  if (error) throw error

  // Garante as 11 atribuições (ignora as que já existem).
  const linhas = TODAS_FUNCOES.map((f) => ({
    escala_id: escala.id,
    funcao_id: f.id,
    voluntario: null,
  }))
  await supabase
    .from('atribuicoes')
    .upsert(linhas, { onConflict: 'escala_id,funcao_id', ignoreDuplicates: true })

  return escala
}

export async function carregarAtribuicoes(escalaId) {
  if (!supabaseConfigurado) {
    return lerLocal()
  }
  const supabase = await getSupabase()
  const { data, error } = await supabase
    .from('atribuicoes')
    .select('funcao_id, voluntario')
    .eq('escala_id', escalaId)
  if (error) throw error
  const obj = {}
  data.forEach((row) => {
    obj[row.funcao_id] = row.voluntario || null
  })
  return obj
}

export async function assumirVaga(escalaId, funcaoId, voluntario) {
  if (!supabaseConfigurado) {
    const atual = lerLocal()
    atual[funcaoId] = voluntario
    gravarLocal(atual)
    return atual
  }
  const supabase = await getSupabase()
  const { error } = await supabase
    .from('atribuicoes')
    .upsert(
      { escala_id: escalaId, funcao_id: funcaoId, voluntario },
      { onConflict: 'escala_id,funcao_id' },
    )
  if (error) throw error
}

export async function liberarVaga(escalaId, funcaoId) {
  if (!supabaseConfigurado) {
    const atual = lerLocal()
    delete atual[funcaoId]
    gravarLocal(atual)
    return atual
  }
  const supabase = await getSupabase()
  const { error } = await supabase
    .from('atribuicoes')
    .update({ voluntario: null })
    .eq('escala_id', escalaId)
    .eq('funcao_id', funcaoId)
  if (error) throw error
}

export async function limparEscala(escalaId) {
  if (!supabaseConfigurado) {
    gravarLocal({})
    return
  }
  const supabase = await getSupabase()
  const { error } = await supabase
    .from('atribuicoes')
    .update({ voluntario: null })
    .eq('escala_id', escalaId)
    .neq('voluntario', '___nunca___')
  if (error) throw error
}

// ----------------------------------------------------------------------------
// REALTIME — assina mudanças nas atribuições de uma escala.
// ----------------------------------------------------------------------------
export async function assinarAtribuicoes(escalaId, aoMudar) {
  if (!supabaseConfigurado) {
    const handler = (e) => {
      if (e.key === CHAVE_LOCAL) {
        aoMudar(lerLocal())
      }
    }
    window.addEventListener('storage', handler)
    return () => window.removeEventListener('storage', handler)
  }

  const supabase = await getSupabase()
  const canal = supabase
    .channel(`atribuicoes:escala=${escalaId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'atribuicoes',
        filter: `escala_id=eq.${escalaId}`,
      },
      () => {
        carregarAtribuicoes(escalaId).then(aoMudar).catch(console.error)
      },
    )
    .subscribe()

  return () => supabase.removeChannel(canal)
}
