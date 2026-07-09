// Funcoes de validacao puras (faceis de testar isoladamente).

// Nome proprio: aceita letras (incluindo acentuadas), espacos e hifen.
// Rejeita so numeros, so simbolos, ou vazio.
export function nomeEhValido(nome = '', { min = 2, max = 80 } = {}) {
  if (typeof nome !== 'string') return false
  const limpo = nome.trim()
  if (limpo.length < min || limpo.length > max) return false
  // Permite letras Unicode (PT-BR), espacos, apostrofo e hifen.
  // Exemplo valido: "Ana Beatriz", "D'Ávila", "João-Pedro".
  return /^[\p{L}][\p{L}\s'-]*$/u.test(limpo)
}

// Telefone: exige entre 10 e 11 digitos (fixo ou celular BR).
export function telefoneEhValido(valor = '') {
  if (typeof valor !== 'string') return false
  const digitos = valor.replace(/\D/g, '')
  return digitos.length >= 10 && digitos.length <= 11
}

// Data de nascimento: formato YYYY-MM-DD, nao futura, e idade plausivel
// (0 a 120 anos). Retorna { ok, erro }.
export function validarDataNascimento(dataISO = '') {
  if (!dataISO) return { ok: false, erro: 'Informe a data de nascimento.' }
  // Valida o formato ISO vindo do <input type="date">.
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dataISO)) {
    return { ok: false, erro: 'Data inválida.' }
  }
  const [a, m, d] = dataISO.split('-').map(Number)
  const data = new Date(a, m - 1, d)
  // Confere que a data montada bate com os componentes (evita 31/02).
  if (
    data.getFullYear() !== a ||
    data.getMonth() !== m - 1 ||
    data.getDate() !== d
  ) {
    return { ok: false, erro: 'Data inexistente.' }
  }
  const hoje = new Date()
  hoje.setHours(0, 0, 0, 0)
  if (data > hoje) return { ok: false, erro: 'A data não pode ser no futuro.' }
  const idadeMs = hoje - data
  const idadeAnos = idadeMs / (1000 * 60 * 60 * 24 * 365.25)
  if (idadeAnos < 0 || idadeAnos > 120) {
    return { ok: false, erro: 'Idade fora do intervalo aceitável.' }
  }
  return { ok: true }
}

// Texto livre (endereco, observacoes): entre 3 e 200 caracteres apos trim.
export function textoLivreEhValido(texto = '', { max = 200 } = {}) {
  if (typeof texto !== 'string') return false
  const limpo = texto.trim()
  return limpo.length >= 3 && limpo.length <= max
}

// Gera um id simples para registros locais (nao criptografico, so para chave
// de lista). Formato: timestamp + contador anti-colisao.
let contadorId = 0
export function gerarId() {
  contadorId = (contadorId + 1) % 100000
  return `${Date.now().toString(36)}-${contadorId.toString(36)}`
}
