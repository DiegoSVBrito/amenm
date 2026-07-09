// Barra lateral de navegacao entre abas.
// No mobile vira uma barra inferior fixa (bottom nav) para polegar.
//
// Props:
//   abaAtual -> string
//   onTrocar -> (id) => void
//   itens    -> [{ id, rotulo, emoji }]
export default function Sidebar({ abaAtual, onTrocar, itens }) {
  return (
    <>
      {/* Sidebar desktop */}
      <aside className="hidden w-60 shrink-0 border-r border-gray-200 bg-white md:flex md:flex-col">
        <div className="flex items-center gap-2 px-5 py-5">
          <span className="text-2xl" aria-hidden="true">🌟</span>
          <div>
            <p className="text-base font-bold leading-tight text-gray-800">AMENM</p>
            <p className="text-xs text-gray-500">Gestão de Escalas</p>
          </div>
        </div>
        <nav className="flex flex-1 flex-col gap-1 px-3" aria-label="Navegação principal">
          {itens.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onTrocar(item.id)}
              aria-current={abaAtual === item.id ? 'page' : undefined}
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition ${
                abaAtual === item.id
                  ? 'bg-amenm-100 text-amenm-900'
                  : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <span className="text-lg" aria-hidden="true">{item.emoji}</span>
              <span className="flex-1">{item.rotulo}</span>
            </button>
          ))}
        </nav>
        <footer className="px-5 py-4 text-xs text-gray-500">
          Protótipo v0.1
        </footer>
      </aside>

      {/* Barra inferior mobile */}
      <nav
        className="fixed inset-x-0 bottom-0 z-40 flex border-t border-gray-200 bg-white md:hidden"
        aria-label="Navegação principal"
      >
        {itens.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onTrocar(item.id)}
            aria-current={abaAtual === item.id ? 'page' : undefined}
            className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-xs font-medium transition ${
              abaAtual === item.id ? 'text-amenm-800' : 'text-gray-600'
            }`}
          >
            <span className="text-xl" aria-hidden="true">{item.emoji}</span>
            {item.rotulo}
          </button>
        ))}
      </nav>
    </>
  )
}
