import { useCallback, useEffect, useRef, useState } from 'react'

// Hook de persistencia em localStorage.
//
// Correcoes vs. versao anterior (bug critico de loop de re-render):
// - Estabiliza `valorInicial` com useRef para evitar re-criacao de callback.
//   Antes, passar um literal como {} ou CAMPO_VAZIO gerava nova referencia a
//   cada render, invalidando useCallback e disparando useEffect em loop.
// - Le apenas no useState lazy (sem useEffect para re-ler o storage).
// - Trata dados corrompidos expondo `erroLeitura` para a UI avisar o usuario.
// - Sincroniza entre abas via evento `storage`.
//
// Retorna: [valor, setValor, { erroLeitura }]
export function useLocalStorage(chave, valorInicial) {
  const inicialRef = useRef(valorInicial)

  const [valor, setValor] = useState(() => {
    try {
      const item = window.localStorage.getItem(chave)
      return item !== null ? JSON.parse(item) : inicialRef.current
    } catch (erro) {
      console.warn(`useLocalStorage[${chave}]: dado corrompido, ignorando.`, erro)
      return inicialRef.current
    }
  })
  const [erroLeitura, setErroLeitura] = useState(false)

  const definirValor = useCallback(
    (novo) => {
      setValor((anterior) => {
        const resolvido = novo instanceof Function ? novo(anterior) : novo
        try {
          window.localStorage.setItem(chave, JSON.stringify(resolvido))
        } catch (erro) {
          console.warn(`useLocalStorage[${chave}]: falha ao gravar.`, erro)
          setErroLeitura(true)
        }
        return resolvido
      })
    },
    [chave],
  )

  // Sincroniza entre abas: se outra aba alterar o valor, atualiza esta.
  useEffect(() => {
    const aoMudarStorage = (e) => {
      if (e.key !== chave) return
      try {
        const novo = e.newValue ? JSON.parse(e.newValue) : inicialRef.current
        setValor(novo)
      } catch {
        /* valor invalido vindo de outra aba: ignora */
      }
    }
    window.addEventListener('storage', aoMudarStorage)
    return () => window.removeEventListener('storage', aoMudarStorage)
  }, [chave])

  return [valor, definirValor, { erroLeitura }]
}
