import { useCallback, useEffect, useState } from 'react'
import {
  assinarAtribuicoes,
  assumirVaga,
  carregarAtribuicoes,
  garantirEscala,
  liberarVaga,
  limparEscala,
} from '../services/escalasService'
import { proximoSabado } from '../utils/escala'

// Hook que carrega e gerencia a escala de uma data, com realtime.
//
// Props:
//   dataISO — data da escala (YYYY-MM-DD). Default: proximo sabado.
//
// Retorna:
//   { escala, escalaId, carregando, erro, assumir, liberar, limpar, online }
export function useEscala(dataISO) {
  const dataFinal = dataISO || paraISO(proximoSabado())

  const [escalaId, setEscalaId] = useState(null)
  const [escala, setEscala] = useState({})
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState(null)

  // Carrega a escala + atribuições ao montar (ou mudar a data).
  useEffect(() => {
    let cancelado = false
    setCarregando(true)
    setErro(null)

    ;(async () => {
      try {
        const escala = await garantirEscala(dataFinal)
        if (cancelado) return
        setEscalaId(escala.id)
        const atribuicoes = await carregarAtribuicoes(escala.id)
        if (cancelado) return
        setEscala(atribuicoes)
        setCarregando(false)
      } catch (e) {
        if (cancelado) return
        console.error('Erro ao carregar escala:', e)
        setErro('Não foi possível carregar a escala.')
        setCarregando(false)
      }
    })()

    return () => {
      cancelado = true
    }
  }, [dataFinal])

  // Assina mudanças em tempo real (realtime no Supabase, storage no local).
  useEffect(() => {
    if (!escalaId) return
    let cancelar = null
    let ativo = true
    assinarAtribuicoes(escalaId, (novas) => {
      if (ativo) setEscala(novas)
    }).then((fn) => {
      cancelar = fn
    })
    return () => {
      ativo = false
      if (cancelar) cancelar()
    }
  }, [escalaId])

  // Otimista: atualiza a UI imediatamente, depois persiste.
  const assumir = useCallback(
    async (funcaoId, voluntario) => {
      setEscala((prev) => ({ ...prev, [funcaoId]: voluntario }))
      try {
        await assumirVaga(escalaId, funcaoId, voluntario)
      } catch (e) {
        // Reverte em caso de erro
        setEscala((prev) => {
          const copia = { ...prev }
          delete copia[funcaoId]
          return copia
        })
        setErro('Falha ao assumir vaga. Tente novamente.')
      }
    },
    [escalaId],
  )

  const liberar = useCallback(
    async (funcaoId) => {
      const anterior = escala[funcaoId]
      setEscala((prev) => {
        const copia = { ...prev }
        delete copia[funcaoId]
        return copia
      })
      try {
        await liberarVaga(escalaId, funcaoId)
      } catch (e) {
        setEscala((prev) => ({ ...prev, [funcaoId]: anterior }))
        setErro('Falha ao liberar vaga. Tente novamente.')
      }
    },
    [escalaId, escala],
  )

  const limpar = useCallback(async () => {
    const backup = { ...escala }
    setEscala({})
    try {
      await limparEscala(escalaId)
    } catch (e) {
      setEscala(backup)
      setErro('Falha ao limpar a escala.')
    }
  }, [escalaId, escala])

  return {
    escala,
    escalaId,
    carregando,
    erro,
    assumir,
    liberar,
    limpar,
    online: Boolean(escalaId && escalaId !== 'local'),
  }
}

// Converte Date para ISO YYYY-MM-DD (local, sem timezone shift).
function paraISO(d) {
  const ano = d.getFullYear()
  const mes = String(d.getMonth() + 1).padStart(2, '0')
  const dia = String(d.getDate()).padStart(2, '0')
  return `${ano}-${mes}-${dia}`
}
