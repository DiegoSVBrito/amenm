// Card generico (container visual).
export default function Card({ titulo, emoji, children, className = '' }) {
  return (
    <section className={`card-base overflow-hidden ${className}`}>
      {(titulo || emoji) && (
        <header className="flex items-center gap-2 border-b border-gray-100 bg-gray-50/60 px-4 py-3">
          {emoji && <span className="text-lg" aria-hidden="true">{emoji}</span>}
          {titulo && (
            <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-600">
              {titulo}
            </h2>
          )}
        </header>
      )}
      <div className="p-4">{children}</div>
    </section>
  )
}
