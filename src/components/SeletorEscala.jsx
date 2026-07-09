import Botao from './Botao'

// Seletor de data de escala (permite ver histórico e criar futuras).
// No modo local, fica oculto (só há "próximo sábado").
//
// Props:
//   dataAtual    string ISO (YYYY-MM-DD) selecionada
//   escalas      [{ id, data, status }] (vinda do Supabase)
//   onSelecionar (dataISO) => void
//   onNovaEscala () => void  (abre input para escolher data)
//   visivel      boolean (ocultar no modo local)
export default function SeletorEscala({
  dataAtual,
  escalas = [],
  onSelecionar,
  onNovaEscala,
  visivel = true,
}) {
  if (!visivel) return null

  const formatarCurto = (iso) => {
    if (!iso) return '—'
    const [a, m, d] = iso.split('-')
    return `${d}/${m}`
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <label htmlFor="sel-escala" className="text-xs font-medium text-gray-600">
        Escala:
      </label>
      <select
        id="sel-escala"
        value={dataAtual || ''}
        onChange={(e) => onSelecionar(e.target.value)}
        className="input-base max-w-[12rem] py-1 text-sm"
      >
        {escalas.length === 0 && (
          <option value="">Nenhuma escala ainda</option>
        )}
        {escalas.map((esc) => (
          <option key={esc.id} value={esc.data}>
            {formatarCurto(esc.data)} {esc.status === 'fechada' ? '(fechada)' : ''}
          </option>
        ))}
      </select>
      <Botao variante="secundario" className="px-2 py-1 text-xs" onClick={onNovaEscala}>
        + Nova data
      </Botao>
    </div>
  )
}
