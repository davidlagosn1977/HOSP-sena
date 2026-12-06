import Notification from '../components/common/Notification.jsx'

export function MensajeCarga({ lectura, texto }) {
  if (lectura.error) return <div>
    <Notification message={lectura.error} />
    <button className="button button--secondary" onClick={lectura.reintentar}>Reintentar</button>
  </div>
  if (lectura.cargando) return <p className="muted" role="status">{texto}</p>
  return null
}

export function TextoClinico({ version }) {
  return <div className="hc-texto">
    <h3>Antecedentes</h3><p>{version.antecedentes || 'Sin antecedentes consignados.'}</p>
    <h3>Observaciones</h3><p>{version.observaciones || 'Sin observaciones consignadas.'}</p>
  </div>
}
