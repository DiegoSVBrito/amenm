import { memo, useState } from 'react'
import Botao from './Botao'

// Card de uma funcao dentro de uma categoria.
// Memoizado: evita re-renderizar todos os cards quando um unico muda.
//
// Props:
//   funcao     -> { id, nome, emoji }
//   voluntario -> string | null  (nome de quem esta escalado)
//   onAssumir  -> (id, nome) => void
//   onLiberar  -> (id) => void
function FuncaoCardBase({ funcao, voluntario, onAssumir, onLiberar }) {
  const [editando, setEditando] = useState(false)
  const [nome, setNome] = useState('')

  const ocupado = Boolean(voluntario)

  const confirmar = () => {
    const limpo = nome.trim().slice(0, 60) // limite de tamanho
    if (!limpo) return
    onAssumir(funcao.id, limpo)
    setNome('')
    setEditando(false)
  }

  const cancelar = () => {
    setNome('')
    setEditando(false)
  }

  const iniciarTroca = () => {
    setNome(voluntario)
    setEditando(true)
  }

  return (
    <div
      className={`flex flex-col gap-2 rounded-lg border p-3 transition ${
        ocupado ? 'border-amenm-200 bg-amenm-50' : 'border-gray-200 bg-white'
      }`}
    >
      <div className="flex items-center gap-2">
        <span className="text-base" aria-hidden="true">{funcao.emoji}</span>
        <span className="text-sm font-semibold text-gray-700">{funcao.nome}</span>
      </div>

      {ocupado && !editando && (
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-sm font-medium text-gray-800" title={voluntario}>
            {voluntario}
          </span>
          <div className="flex shrink-0 gap-1">
            <Botao
              variante="fantasma"
              className="px-2 py-1 text-xs"
              onClick={iniciarTroca}
            >
              Trocar
            </Botao>
            <Botao
              variante="perigo"
              className="px-2 py-1 text-xs"
              onClick={() => onLiberar(funcao.id)}
            >
              Liberar
            </Botao>
          </div>
        </div>
      )}

      {!ocupado && !editando && (
        <Botao
          variante="secundario"
          className="w-full py-1.5 text-xs"
          onClick={() => setEditando(true)}
        >
          + Assumir Vaga
        </Botao>
      )}

      {editando && (
        <div className="flex flex-col gap-2">
          <label className="sr-only" htmlFor={`input-${funcao.id}`}>
            Nome do voluntário para {funcao.nome}
          </label>
          <input
            id={`input-${funcao.id}`}
            autoFocus
            type="text"
            maxLength={60}
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') confirmar()
              if (e.key === 'Escape') cancelar()
            }}
            placeholder="Nome do voluntário"
            className="input-base text-sm"
          />
          <div className="flex gap-2">
            <Botao
              variante="primario"
              className="flex-1 py-1.5 text-xs"
              onClick={confirmar}
              disabled={!nome.trim()}
            >
              Confirmar
            </Botao>
            <Botao
              variante="fantasma"
              className="px-3 py-1.5 text-xs"
              onClick={cancelar}
            >
              Cancelar
            </Botao>
          </div>
        </div>
      )}
    </div>
  )
}

const FuncaoCard = memo(FuncaoCardBase)
export default FuncaoCard
