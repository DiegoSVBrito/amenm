import Login from './Login'
import Botao from './Botao'

// Protege conteúdo que exige autenticação.
// - No modo local: sempre deixa passar (não há backend para proteger).
// - No modo Supabase: mostra Login se não autenticado; mostra o conteúdo + botão
//   "Sair" se autenticado.
//
// Props:
//   usuario, carregando, erro, onEntrar, onSair, configurado
//   children  — conteúdo protegido (a Secretaria)
export default function LoginGate({
  usuario,
  carregando,
  erro,
  onEntrar,
  onSair,
  configurado,
  children,
}) {
  // Modo local: sem auth, sempre passa.
  if (!configurado) {
    return <>{children}</>
  }

  if (carregando) {
    return (
      <div className="flex items-center justify-center py-20">
        <p className="text-sm text-gray-500">Verificando acesso...</p>
      </div>
    )
  }

  if (!usuario) {
    return <Login onEntrar={onEntrar} erro={erro} />
  }

  return (
    <>
      <div className="mb-3 flex items-center justify-between rounded-lg bg-gray-50 px-3 py-2 text-xs text-gray-600">
        <span>
          Conectado como <strong className="text-gray-800">{usuario.email}</strong>
        </span>
        <Botao variante="fantasma" className="px-2 py-1 text-xs" onClick={onSair}>
          Sair
        </Botao>
      </div>
      {children}
    </>
  )
}
