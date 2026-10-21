import { useEffect, useId, useRef } from 'react'
import { createPortal } from 'react-dom'

export default function Modal({ title, description, children, footer, onClose, busy = false, compact = false }) {
  const titleId = useId()
  const descriptionId = useId()
  const dialog = useRef(null)
  const close = useRef(onClose)
  useEffect(() => { close.current = onClose }, [onClose])

  useEffect(() => {
    const previousFocus = document.activeElement
    const previousOverflow = document.body.style.overflow
    const root = document.getElementById('root')
    const previousInert = root?.inert
    if (root) root.inert = true
    document.body.style.overflow = 'hidden'
    dialog.current.focus()
    return () => {
      document.body.style.overflow = previousOverflow
      if (root) root.inert = previousInert
      if (previousFocus?.isConnected) previousFocus.focus()
    }
  }, [])

  function handleKeyDown(event) {
    if (event.key === 'Escape') {
      event.stopPropagation()
      if (!busy) close.current()
    }
    if (event.key !== 'Tab') return
    const items = [...dialog.current.querySelectorAll('button, input, select, textarea, a[href], [tabindex="0"]')]
      .filter((item) => !item.matches(':disabled') && item.getClientRects().length)
    const first = items[0]
    const last = items[items.length - 1]
    if (!first) { event.preventDefault(); return }
    if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog.current)) {
      event.preventDefault(); last.focus()
    } else if (!event.shiftKey && (document.activeElement === last || document.activeElement === dialog.current)) {
      event.preventDefault(); first.focus()
    }
  }

  return createPortal(
    <div className="hosp-ui modal-overlay">
      <section ref={dialog} className={`modal${compact ? ' modal--compact' : ''}`} role="dialog" aria-modal="true"
        aria-labelledby={titleId} aria-describedby={description ? descriptionId : undefined} aria-busy={busy} tabIndex={-1} onKeyDown={handleKeyDown}>
        <header className="modal-heading">
          <div><h2 id={titleId}>{title}</h2>{description && <p id={descriptionId}>{description}</p>}</div>
          <button className="icon-button" type="button" aria-label="Cerrar modal" onClick={onClose} disabled={busy}>×</button>
        </header>
        <div className="modal-content">{children}</div>
        {footer && <footer className="modal-footer">{footer}</footer>}
      </section>
    </div>, document.body,
  )
}
