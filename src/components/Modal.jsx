import { useEffect, useRef } from 'react'

// Modal reutilizavel com focus trap (a11y).
//
// Correcoes vs. versao anterior:
// - Implementa focus trap: foco fica preso dentro do modal enquanto aberto.
// - Salva o elemento que tinha foco antes de abrir e o restaura ao fechar.
// - Fecha com ESC e ao clicar no backdrop (mas respeita `fecharAoClicarFora`).
//
// Props:
//   aberto            boolean
//   aoFechar          () => void
//   titulo            string
//   fecharAoClicarFora boolean (default true)
//   largura           'sm' | 'md' | 'lg' (default 'md')
export default function Modal({
  aberto,
  aoFechar,
  titulo,
  children,
  fecharAoClicarFora = true,
  largura = 'md',
}) {
  const refPainel = useRef(null)
  const focoAnterior = useRef(null)

  // Tamanhos
  const maxLargura = { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-2xl' }[largura]

  useEffect(() => {
    if (!aberto) return

    // Salva quem tinha foco antes de abrir.
    focoAnterior.current = document.activeElement

    // Move o foco para o primeiro elemento focavel do modal.
    const focarPrimeiro = () => {
      const painel = refPainel.current
      if (!painel) return
      const focaveis = painel.querySelectorAll(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
      )
      if (focaveis.length) focaveis[0].focus()
    }
    focarPrimeiro()

    const aoPressionar = (e) => {
      if (e.key === 'Escape') {
        aoFechar()
        return
      }
      if (e.key === 'Tab') {
        // Focus trap: mantem o Tab dentro do modal.
        const painel = refPainel.current
        if (!painel) return
        const focaveis = Array.from(
          painel.querySelectorAll(
            'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
          ),
        ).filter((el) => !el.disabled)
        if (focaveis.length === 0) return
        const primeiro = focaveis[0]
        const ultimo = focaveis[focaveis.length - 1]
        if (e.shiftKey && document.activeElement === primeiro) {
          e.preventDefault()
          ultimo.focus()
        } else if (!e.shiftKey && document.activeElement === ultimo) {
          e.preventDefault()
          primeiro.focus()
        }
      }
    }

    document.addEventListener('keydown', aoPressionar)
    document.body.style.overflow = 'hidden'

    return () => {
      document.removeEventListener('keydown', aoPressionar)
      document.body.style.overflow = ''
      // Restaura o foco ao elemento que abriu o modal.
      if (focoAnterior.current && focoAnterior.current.focus) {
        focoAnterior.current.focus()
      }
    }
  }, [aberto, aoFechar])

  if (!aberto) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4"
      onClick={fecharAoClicarFora ? aoFechar : undefined}
      role="dialog"
      aria-modal="true"
      aria-label={titulo}
    >
      <div
        ref={refPainel}
        tabIndex={-1}
        className={`card-base flex max-h-[90vh] w-full ${maxLargura} flex-col rounded-b-none outline-none sm:rounded-xl`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-3">
          <h2 className="text-base font-semibold text-gray-800">{titulo}</h2>
          <button
            type="button"
            onClick={aoFechar}
            className="rounded-md p-1 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600"
            aria-label="Fechar"
          >
            <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <path d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z" />
            </svg>
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
      </div>
    </div>
  )
}
