// Componente de botao reutilizavel com variantes de estilo.
// Correcao: tons ajustados para contraste WCAG AA (>= 4.5:1).
// variantes: primario | secundario | fantasma | perigo | whatsapp
const variantes = {
  primario:
    'bg-amenm-800 text-white hover:bg-amenm-900 focus:ring-amenm-200 disabled:bg-amenm-600',
  secundario:
    'bg-white text-gray-800 border border-gray-300 hover:bg-gray-50 focus:ring-gray-200',
  fantasma: 'bg-transparent text-gray-700 hover:bg-gray-100 focus:ring-gray-200',
  perigo:
    'bg-white text-red-700 border border-red-200 hover:bg-red-50 focus:ring-red-200',
  whatsapp:
    'bg-green-600 text-white hover:bg-green-700 focus:ring-green-200 disabled:bg-green-400',
}

export default function Botao({
  children,
  variante = 'primario',
  tipo = 'button',
  className = '',
  ...props
}) {
  return (
    <button
      type={tipo}
      className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2
        text-sm font-semibold shadow-sm transition focus:outline-none focus:ring-2
        disabled:cursor-not-allowed disabled:opacity-70 ${variantes[variante]} ${className}`}
      {...props}
    >
      {children}
    </button>
  )
}
