import Botao from './Botao'
import ConfirmacaoModal from './ConfirmacaoModal'
import { useState } from 'react'
import { calcularIdade, formatarDataBR } from '../utils/termo'

// Lista dos menores cadastrados, com acoes de gerar PDF, editar e excluir.
//
// Props:
//   cadastros -> [{ id, nomeCrianca, ... }]
//   onGerarPdf   (cadastro) => void
//   onEditar     (cadastro) => void
//   onExcluir    (id) => void
export default function ListaCadastros({ cadastros = [], onGerarPdf, onEditar, onExcluir }) {
  const [alvoExclusao, setAlvoExclusao] = useState(null)

  if (cadastros.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-gray-300 bg-gray-50 p-6 text-center">
        <p className="text-sm text-gray-500">
          Nenhuma criança cadastrada ainda.
        </p>
        <p className="mt-1 text-xs text-gray-400">
          Preencha o formulário acima para cadastrar.
        </p>
      </div>
    )
  }

  return (
    <>
      <ul className="flex flex-col gap-2">
        {cadastros.map((c) => {
          const idade = calcularIdade(c.dataNascimento)
          return (
            <li
              key={c.id}
              className="flex flex-col gap-2 rounded-lg border border-gray-200 bg-white p-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-gray-800">
                  {c.nomeCrianca}
                  {idade != null && (
                    <span className="ml-2 text-xs font-normal text-gray-500">
                      {idade} anos
                    </span>
                  )}
                </p>
                <p className="truncate text-xs text-gray-500">
                  Resp.: {c.nomeResponsavel} · Nasc.: {formatarDataBR(c.dataNascimento) || '—'}
                  {c.possuiAlergia === 'sim' && (
                    <span className="ml-1 text-red-600">· Alergia: {c.qualAlergia || 'não especificada'}</span>
                  )}
                </p>
              </div>
              <div className="flex shrink-0 gap-1">
                <Botao variante="primario" className="px-2 py-1 text-xs" onClick={() => onGerarPdf(c)}>
                  PDF
                </Botao>
                <Botao variante="secundario" className="px-2 py-1 text-xs" onClick={() => onEditar(c)}>
                  Editar
                </Botao>
                <Botao variante="perigo" className="px-2 py-1 text-xs" onClick={() => setAlvoExclusao(c)}>
                  Excluir
                </Botao>
              </div>
            </li>
          )
        })}
      </ul>

      <ConfirmacaoModal
        aberto={Boolean(alvoExclusao)}
        titulo="Excluir cadastro"
        mensagem={
          alvoExclusao
            ? `Excluir permanentemente o cadastro de ${alvoExclusao.nomeCrianca}? Esta ação não pode ser desfeita.`
            : ''
        }
        textoOk="Excluir"
        varianteOk="perigo"
        onConfirmar={() => {
          onExcluir(alvoExclusao.id)
          setAlvoExclusao(null)
        }}
        onCancelar={() => setAlvoExclusao(null)}
      />
    </>
  )
}
