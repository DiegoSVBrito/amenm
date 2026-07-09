import { useState } from 'react'
import Sidebar from './components/Sidebar'
import EscalasSabado from './pages/EscalasSabado'
import Secretaria from './pages/Secretaria'
import { MODO } from './lib/supabaseClient'

const ABAS = [
  { id: 'escalas', rotulo: 'Escalas de Sábado', emoji: '📅' },
  { id: 'secretaria', rotulo: 'Secretaria', emoji: '📄' },
]

export default function App() {
  const [aba, setAba] = useState('escalas')

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <Sidebar abaAtual={aba} onTrocar={setAba} itens={ABAS} />
      <main className="flex-1 overflow-x-hidden px-4 pb-24 pt-5 md:px-8 md:pb-8">
        {/* Cabeçalho mobile */}
        <div className="mb-4 flex items-center justify-between gap-2 md:hidden">
          <div className="flex items-center gap-2">
            <span className="text-2xl" aria-hidden="true">🌟</span>
            <div>
              <p className="text-lg font-bold leading-tight text-gray-800">AMENM</p>
              <p className="text-xs text-gray-500">Associação Beneficente</p>
            </div>
          </div>
          {MODO === 'supabase' && (
            <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700">
              Online
            </span>
          )}
        </div>

        {aba === 'escalas' && <EscalasSabado />}
        {aba === 'secretaria' && <Secretaria />}
      </main>
    </div>
  )
}
