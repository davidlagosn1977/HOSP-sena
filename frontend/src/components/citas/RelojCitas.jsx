import { Activity, useSyncExternalStore } from 'react'
import { leerReloj, sincronizarReloj, suscribirReloj } from '../../services/relojAgenda.js'

export default function RelojCitas({ children }) {
  const { referencia, error } = useSyncExternalStore(suscribirReloj, leerReloj)
  return <>
    {error ? <div role="alert">{error} <button className="button button--secondary" onClick={sincronizarReloj}>Reintentar</button></div>
      : !referencia && <p role="status">Consultando la hora de la agenda…</p>}
    {referencia && <Activity mode={error ? 'hidden' : 'visible'}>{children}</Activity>}
  </>
}
