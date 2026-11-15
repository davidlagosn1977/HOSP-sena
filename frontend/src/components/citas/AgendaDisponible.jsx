import { useEffect, useState } from 'react'
import Notification from '../common/Notification.jsx'
import { consultarAgenda } from '../../services/citaService.js'

const turnos = ['Mañana', 'Tarde', 'Noche']
const turnoDe = opcion => {
  const hora = Number(opcion.fechaHoraInicio.slice(11, 13))
  if (hora < 12) return 'Mañana'
  return hora < 18 ? 'Tarde' : 'Noche'
}

export default function AgendaDisponible({ criterios, especialidad, seleccion, elegir, reintentar }) {
  const [opciones, setOpciones] = useState(null)
  const [error, setError] = useState('')
  const [filtro, setFiltro] = useState('')
  useEffect(() => {
    const controller = new AbortController()
    consultarAgenda(criterios, controller.signal).then(datos => {
      if (!Array.isArray(datos)) throw new Error('No se pudo leer la agenda.')
      if (!controller.signal.aborted) setOpciones(datos)
    }).catch(e => {
      if (!controller.signal.aborted) setError(e.message)
    })
    return () => controller.abort()
  }, [criterios])

  if (error) return <><Notification message={error} /><button className="button button--secondary" onClick={reintentar}>Reintentar consulta</button></>
  if (!opciones) return <p role="status">Consultando disponibilidad…</p>
  if (!opciones.length) return <p className="cita-empty" role="status">No encontramos horarios disponibles para los criterios seleccionados. Puedes cambiar la fecha, la especialidad o la duración para consultar otras opciones.</p>
  const turno = filtro || turnoDe(opciones[0])
  const visibles = opciones.filter(opcion => turnoDe(opcion) === turno)
  return <>
    <div className="cita-segmentos" role="group" aria-label="Franja del día">
      {turnos.map(nombre => <button key={nombre} aria-pressed={nombre === turno} onClick={() => {
        if (nombre !== turno) { setFiltro(nombre); elegir(null) }
      }}>{nombre}</button>)}
    </div>
    <fieldset className="cita-opciones"><legend className="sr-only">Selecciona un médico y un horario</legend>
      {visibles.map(opcion => <label className="cita-opcion" key={opcion.idMedico + '/' + opcion.fechaHoraInicio}>
        <input type="radio" name="horario" checked={seleccion === opcion} onChange={() => elegir(opcion)} />
        <strong>{opcion.fechaHoraInicio.slice(11, 16)} – {opcion.fechaHoraFin.slice(11, 16)}</strong>
        <span>{opcion.nombres} {opcion.apellidos}<small>{especialidad}</small></span>
      </label>)}
    </fieldset>
    <p className="muted" role="status">{visibles.length ? visibles.length + (visibles.length === 1 ? ' opción disponible' : ' opciones disponibles') : 'Sin horarios en esta franja. Selecciona otra.'}</p>
  </>
}
