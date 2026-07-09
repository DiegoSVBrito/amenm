import { CATEGORIAS, TODAS_FUNCOES } from '../data/categorias'

// Constante unica para o total de funcoes (evita recalculo duplicado).
export const TOTAL_FUNCOES = TODAS_FUNCOES.length

// Calcula a data do proximo sabado a partir de "hoje".
// Se hoje for sabado, retorna o PROXIMO sabado (nao hoje).
export function proximoSabado(data = new Date()) {
  const d = new Date(data)
  const dia = d.getDay() // 0=Dom, 1=Seg, ..., 6=Sab
  // Distancia em dias ate o sabado. O `|| 7` garante que, se hoje for sabado
  // (resultado 0), pulamos para o proximo sabado (+7) em vez de ficar em hoje.
  const ateSabado = (6 - dia + 7) % 7 || 7
  d.setDate(d.getDate() + ateSabado)
  d.setHours(0, 0, 0, 0)
  return d
}

const MESES = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
]

// Formata data por extenso: "12 de julho de 2026".
export function formatarData(d) {
  if (!(d instanceof Date) || Number.isNaN(d.getTime())) return ''
  return `${d.getDate()} de ${MESES[d.getMonth()]} de ${d.getFullYear()}`
}

// Conta quantas vagas estao preenchidas, considerando apenas strings validas
// cuja chave exista nas funcoes conhecidas (evita chaves orfas/lixo).
export function contarPreenchidas(escala = {}) {
  const idsValidos = new Set(TODAS_FUNCOES.map((f) => f.id))
  return Object.entries(escala).reduce((acc, [id, nome]) => {
    if (idsValidos.has(id) && typeof nome === 'string' && nome.trim()) {
      return acc + 1
    }
    return acc
  }, 0)
}

// Gera o texto formatado para WhatsApp a partir da escala.
export function gerarTextoWhatsApp(dataFormatada, escala = {}) {
  const linhas = []
  linhas.push('🌟 *ESCALA AMENM - SÁBADO* 🌟')
  if (dataFormatada) linhas.push(`📅 ${dataFormatada}`)
  linhas.push('')

  const preenchido = contarPreenchidas(escala)

  CATEGORIAS.forEach((cat) => {
    linhas.push(`${cat.emoji} *${cat.nome.toUpperCase()}*`)
    cat.funcoes.forEach((f) => {
      const nome = escala[f.id]
      if (typeof nome === 'string' && nome.trim()) {
        linhas.push(`${f.emoji} ${f.nome}: *${nome.trim()}*`)
      } else {
        linhas.push(`${f.emoji} ${f.nome}: _vaga aberta_`)
      }
    })
    linhas.push('')
  })

  linhas.push(`✅ ${preenchido}/${TOTAL_FUNCOES} vagas preenchidas`)
  return linhas.join('\n')
}

// --- Compartilhamento por URL (escala ilhada -> compartilhavel) ---
//
// Serializa a escala para um parametro de URL curto (?e=...).
// Usa base64 URL-safe (UTF-8 seguro). Retorna null se a escala estiver vazia.

function paraBase64Url(str) {
  // Converte UTF-8 -> base64 -> base64 URL-safe (sem +/=).
  const utf8 = unescape(encodeURIComponent(str))
  const b64 = btoa(utf8)
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function deBase64Url(str) {
  const b64 = str.replace(/-/g, '+').replace(/_/g, '/')
  const utf8 = atob(b64)
  return decodeURIComponent(escape(utf8))
}

// Remove voluntarios com nome vazio antes de serializar (URL menor).
export function escalaParaParametro(escala = {}) {
  const limpa = {}
  Object.entries(escala).forEach(([id, nome]) => {
    if (typeof nome === 'string' && nome.trim()) limpa[id] = nome.trim()
  })
  if (Object.keys(limpa).length === 0) return ''
  try {
    return paraBase64Url(JSON.stringify(limpa))
  } catch (erro) {
    console.warn('Falha ao serializar escala para URL:', erro)
    return ''
  }
}

export function parametroParaEscala(param = '') {
  if (!param) return {}
  try {
    const obj = JSON.parse(deBase64Url(param))
    return typeof obj === 'object' && obj ? obj : {}
  } catch {
    return {}
  }
}

// Monta a URL completa de compartilhamento.
export function montarUrlCompartilhamento(escala = {}) {
  const param = escalaParaParametro(escala)
  if (!param) return ''
  const url = new URL(window.location.href)
  url.search = `?e=${param}`
  url.hash = ''
  return url.toString()
}
