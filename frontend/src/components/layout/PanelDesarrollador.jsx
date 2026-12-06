import { useRef, useState } from 'react'
import Modal from '../common/Modal.jsx'
import solicitar from '../../services/solicitar.js'
import { sincronizarReloj } from '../../services/relojAgenda.js'
import { horaBogota } from '../citas/atencion.js'

function Formulario({ referencia, cerrar }) {
  const [civil] = useState(() => new Date(horaBogota()).toISOString())
  const [activar, setActivar] = useState(referencia.simulado)
  const [fecha, setFecha] = useState(civil.slice(0, 10))
  const [hora, setHora] = useState(civil.slice(11, 16))
  const [clave, setClave] = useState('')
  const [mensaje, setMensaje] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const bloqueo = useRef(false)

  async function enviar(restablecer) {
    if (bloqueo.current) return
    bloqueo.current = true
    setOcupado(true)
    setMensaje('')
    try {
      const headers = { Authorization: 'Bearer ' + clave }
      const opciones = restablecer ? { method: 'DELETE', headers } : {
        method: 'PUT', headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({ fechaHora: fecha + 'T' + hora }),
      }
      await solicitar('/api/dev/reloj', { ...opciones, signal: AbortSignal.timeout(5000) })
      cerrar()
    } catch (error) {
      setMensaje(error.message)
    } finally {
      await sincronizarReloj()
      bloqueo.current = false
      setOcupado(false)
    }
  }

  return <Modal compact title="Desarrollador" description="Reloj de Citas y Atenciones · America/Bogota" busy={ocupado}
    onClose={cerrar} footer={<>
      <button className="button button--secondary" disabled={ocupado || !referencia.simulado || !clave} onClick={() => enviar(true)}>Restablecer hora real</button>
      <button form="simular-hora" className="button button--primary" disabled={ocupado || !activar || !clave}>Aplicar simulación</button>
    </>}>
    <form id="simular-hora" className="form-content" onSubmit={e => { e.preventDefault(); if (activar && clave) enviar(false) }}>
      <label><input type="checkbox" role="switch" checked={activar} onChange={e => setActivar(e.target.checked)} /> Activar Time Injection</label>
      <label className="field">Fecha<input type="date" min="1000-01-01" max="9999-12-31" required disabled={!activar} value={fecha} onChange={e => setFecha(e.target.value)} /></label>
      <label className="field">Hora<input type="time" required disabled={!activar} value={hora} onChange={e => setHora(e.target.value)} /></label>
      <p>La hora elegida quedará fija para toda esta instancia hasta que apliques otra o restablezcas la hora real.</p>
      <label className="field">Clave de desarrollo<input type="password" autoComplete="off" value={clave} onChange={e => setClave(e.target.value)} /></label>
      {mensaje && <p role="alert">{mensaje}</p>}
    </form>
  </Modal>
}

export default function PanelDesarrollador({ referencia }) {
  const [abierto, setAbierto] = useState(false)
  return <>
    <button className="button button--secondary" aria-haspopup="dialog" onClick={() => setAbierto(true)}>Desarrollador</button>
    {abierto && <Formulario referencia={referencia} cerrar={() => setAbierto(false)} />}
  </>
}
