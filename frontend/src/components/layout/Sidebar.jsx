import { NavLink, useMatch } from 'react-router-dom'
import logoHosp from '../../assets/branding/logo-hosp.png'

const sections = [
  ['Historia clínica', <><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M9 8h6m-3-3v6m-5 4h10m-10 3h7"/></>],
  ['Reportes', <><path d="M4 3v18h17M8 16v-4m5 4V7m5 9v-6"/></>],
]
function NavIcon({ children }) {
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
}
export default function Sidebar() {
  const enMedicos = useMatch('/medicos')
  const enCitas = useMatch('/citas/*')
  return <aside className="app-sidebar">
    <div className="brand"><img className="brand-logo" src={logoHosp} alt="HOSP — Sistema hospitalario" /></div>
    <nav aria-label="Navegación principal">
      <span className="nav-item nav-item--unavailable" aria-disabled="true"><NavIcon><path d="m3 10 9-7 9 7v11h-7v-7h-4v7H3Z"/></NavIcon>Inicio</span>
      <NavLink className="nav-item" to="/pacientes"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><circle cx="9" cy="7" r="3"/><path d="M3 21v-4a6 6 0 0 1 12 0v4M16 4a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 4v4"/></svg>Pacientes</NavLink>
      <NavLink className="nav-item" to="/medicos"><NavIcon><path d="M5 3v5a5 5 0 0 0 10 0V3M3 3h4m6 0h4m-7 10v3a5 5 0 0 0 10 0v-3m-2 0h4" /></NavIcon>Médicos</NavLink>
      <NavLink className="nav-item" to="/citas"><NavIcon><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 2v6m10-6v6M3 10h18m-9 3v5m-3-2.5h6"/></NavIcon>Citas</NavLink>
      {sections.map(([label, icon]) => <span key={label} className="nav-item nav-item--unavailable" aria-disabled="true" title="Módulo no disponible en esta versión"><NavIcon>{icon}</NavIcon>{label}</span>)}
    </nav>
    <p className="sidebar-note">Gestión de información<br />de {enCitas ? 'citas' : enMedicos ? 'médicos' : 'pacientes'}</p>
  </aside>
}
