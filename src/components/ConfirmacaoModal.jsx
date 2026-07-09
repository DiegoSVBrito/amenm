import Botao from './Botao'
import Modal from './Modal'

// Modal de confirmacao reutilizavel (substitui window.confirm, que nao estiliza
// e bloqueia o event loop).
//
// Props:
//   aberto      boolean
//   titulo      string
//   mensagem    string
//   textoOk     string (default "Confirmar")
//   textoCancelar string (default "Cancelar")
//   varianteOk  variante do Botao (default "primario")
//   onConfirmar () => void
//   onCancelar  () => void
export default function ConfirmacaoModal({
  aberto,
  titulo = 'Confirmação',
  mensagem,
  textoOk = 'Confirmar',
  textoCancelar = 'Cancelar',
  varianteOk = 'primario',
  onConfirmar,
  onCancelar,
}) {
  return (
    <Modal aberto={aberto} aoFechar={onCancelar} titulo={titulo} largura="sm" fecharAoClicarFora={false}>
      <p className="text-sm text-gray-600">{mensagem}</p>
      <div className="mt-5 flex justify-end gap-2">
        <Botao variante="secundario" onClick={onCancelar}>
          {textoCancelar}
        </Botao>
        <Botao variante={varianteOk} onClick={onConfirmar} autoFocus>
          {textoOk}
        </Botao>
      </div>
    </Modal>
  )
}
