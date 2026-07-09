import { getSupabase, supabaseConfigurado } from '../lib/supabaseClient'
import { gerarId } from '../utils/validacoes'

// ============================================================================
// Servico de Cadastros de menores (Secretaria).
//
// Modo duplo:
//   - Se supabaseConfigurado: usa Supabase (tabela `cadastros`, exige auth).
//   - Caso contrario: usa localStorage (fallback).
//
// Mapeamento de campos: o front usa camelCase (nomeCrianca), o banco usa
// snake_case (nome_crianca). As funções abaixo fazem a conversão.
// ============================================================================

const CHAVE_LOCAL = 'amenm:cadastros'

function lerLocal() {
  try {
    const raw = localStorage.getItem(CHAVE_LOCAL)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function gravarLocal(lista) {
  try {
    localStorage.setItem(CHAVE_LOCAL, JSON.stringify(lista))
  } catch (e) {
    console.warn('Falha ao gravar cadastros locais:', e)
  }
}

function paraBanco(c) {
  return {
    nome_crianca: c.nomeCrianca,
    data_nascimento: c.dataNascimento,
    possui_alergia: c.possuiAlergia === 'sim',
    qual_alergia: c.qualAlergia || null,
    nome_responsavel: c.nomeResponsavel,
    telefone: c.telefone,
    endereco: c.endereco,
    contato_emergencia: c.contatoEmergencia,
    autoriza: c.autoriza,
    consentimento_dados: c.consentimentoDados,
  }
}

function doBanco(row) {
  return {
    id: row.id,
    nomeCrianca: row.nome_crianca,
    dataNascimento: row.data_nascimento,
    possuiAlergia: row.possui_alergia ? 'sim' : 'nao',
    qualAlergia: row.qual_alergia || '',
    nomeResponsavel: row.nome_responsavel,
    telefone: row.telefone,
    endereco: row.endereco,
    contatoEmergencia: row.contato_emergencia,
    autoriza: row.autoriza,
    consentimentoDados: row.consentimento_dados,
    criadoEm: row.created_at ? new Date(row.created_at).getTime() : Date.now(),
  }
}

// --- API ---

export async function listarCadastros() {
  if (!supabaseConfigurado) {
    return lerLocal()
  }
  const supabase = await getSupabase()
  const { data, error } = await supabase
    .from('cadastros')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data || []).map(doBanco)
}

export async function criarCadastro(dados) {
  if (!supabaseConfigurado) {
    const novo = { id: gerarId(), criadoEm: Date.now(), ...dados }
    const lista = lerLocal()
    gravarLocal([novo, ...lista])
    return novo
  }
  const supabase = await getSupabase()
  const { data, error } = await supabase
    .from('cadastros')
    .insert(paraBanco(dados))
    .select('*')
    .single()
  if (error) throw error
  return doBanco(data)
}

export async function atualizarCadastro(id, dados) {
  if (!supabaseConfigurado) {
    const lista = lerLocal().map((c) => (c.id === id ? { ...c, ...dados } : c))
    gravarLocal(lista)
    return lista.find((c) => c.id === id)
  }
  const supabase = await getSupabase()
  const { data, error } = await supabase
    .from('cadastros')
    .update(paraBanco(dados))
    .eq('id', id)
    .select('*')
    .single()
  if (error) throw error
  return doBanco(data)
}

export async function excluirCadastro(id) {
  if (!supabaseConfigurado) {
    gravarLocal(lerLocal().filter((c) => c.id !== id))
    return
  }
  const supabase = await getSupabase()
  const { error } = await supabase.from('cadastros').delete().eq('id', id)
  if (error) throw error
}
