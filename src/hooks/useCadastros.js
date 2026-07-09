import { useCallback, useEffect, useState } from 'react'
import {
  criarCadastro,
  excluirCadastro,
  listarCadastros,
  atualizarCadastro,
} from '../services/cadastrosService'

// Hook para gerenciar a lista de cadastros de menores (Secretaria).
// Funciona com Supabase (requer auth) ou localStorage (fallback).
//
// Retorna:
//   { cadastros, carregando, erro, salvar, excluir, recarregar }
export function useCadastros() {
  const [cadastros, setCadastros] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState(null)

  const recarregar = useCallback(async () => {
    setCarregando(true)
    setErro(null)
    try {
      const lista = await listarCadastros()
      setCadastros(lista)
    } catch (e) {
      console.error('Erro ao carregar cadastros:', e)
      setErro('Não foi possível carregar os cadastros.')
    } finally {
      setCarregando(false)
    }
  }, [])

  useEffect(() => {
    recarregar()
  }, [recarregar])

  const salvar = useCallback(
    async (dados) => {
      try {
        if (dados.id) {
          const atualizado = await atualizarCadastro(dados.id, dados)
          setCadastros((prev) =>
            prev.map((c) => (c.id === dados.id ? atualizado : c)),
          )
          return atualizado
        }
        const novo = await criarCadastro(dados)
        setCadastros((prev) => [novo, ...prev])
        return novo
      } catch (e) {
        console.error('Erro ao salvar cadastro:', e)
        setErro('Falha ao salvar o cadastro.')
        throw e
      }
    },
    [],
  )

  const excluir = useCallback(async (id) => {
    try {
      await excluirCadastro(id)
      setCadastros((prev) => prev.filter((c) => c.id !== id))
    } catch (e) {
      console.error('Erro ao excluir cadastro:', e)
      setErro('Falha ao excluir o cadastro.')
      throw e
    }
  }, [])

  return { cadastros, carregando, erro, salvar, excluir, recarregar }
}
