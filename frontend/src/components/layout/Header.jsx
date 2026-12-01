import { lazy, Suspense, useEffect, useId, useRef, useState, useSyncExternalStore } from 'react'

import { leerReloj, suscribirReloj } from '../../services/relojAgenda.js'

const PanelDesarrollador = import.meta.env.DEV ? lazy(() => import('./PanelDesarrollador.jsx')) : null
const formato = new Intl.DateTimeFormat('es-CO', { timeZone: 'America/Bogota', dateStyle: 'short', timeStyle: 'short' })

export default function Header() {
  const { referencia, error } = useSyncExternalStore(suscribirReloj, leerReloj)
  const [open, setOpen] = useState(false)
  const account = useRef(null)
  const toggle = useRef(null)
  const panelId = useId()

  useEffect(() => {
    if (!open) return
    function closeOutside(event) {
      if (!account.current?.contains(event.target)) setOpen(false)
    }
    function closeWithEscape(event) {
      if (event.key === 'Escape') { setOpen(false); toggle.current?.focus() }
    }
    document.addEventListener('pointerdown', closeOutside)
    document.addEventListener('focusin', closeOutside)
    document.addEventListener('keydown', closeWithEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOutside)
      document.removeEventListener('focusin', closeOutside)
      document.removeEventListener('keydown', closeWithEscape)
    }
  }, [open])

  return <header className="app-header">
    <label className="search-field global-search" title="Búsqueda global disponible próximamente">
      <span className="sr-only">Búsqueda global (próximamente)</span>
      <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
      <input type="search" placeholder="Buscar pacientes, médicos o citas…" disabled />
    </label>
    <div className="header-actions">
      {referencia?.simulado && <strong role="status" className="citas-badge" data-estado="Programada">Hora simulada · {formato.format(referencia.instante)}</strong>}
      {PanelDesarrollador && referencia?.habilitado && !error && <Suspense fallback={null}><PanelDesarrollador referencia={referencia} /></Suspense>}
      <button className="icon-button" disabled aria-label="Notificaciones (próximamente)" title="Notificaciones disponibles próximamente">
        <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg>
      </button>
      <div className="account" ref={account}>
        <button className="account-toggle" ref={toggle} aria-expanded={open} aria-controls={panelId} onClick={() => setOpen(!open)}>
          <span className="account-avatar" aria-hidden="true">US</span>
          <span className="account-identity"><strong>Usuario</strong><span>Rol por conectar</span></span>
          <span aria-hidden="true">⌄</span><span className="sr-only">Opciones de usuario</span>
        </button>
        {open && <div className="account-panel" id={panelId}>
          <p className="account-note">Cuenta pendiente de conexión</p>
          <button type="button" disabled>Configuración <small>Próximamente</small></button>
          <button type="button" className="account-signout" disabled>Cerrar sesión <small>Próximamente</small></button>
        </div>}
      </div>
    </div>
  </header>
}






