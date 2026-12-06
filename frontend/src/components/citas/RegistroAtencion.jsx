import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useHistoriasDeCitas, useHoraBogota } from './useAtenciones.js'
import Notification from '../common/Notification.jsx'
import { diaDelReloj, horaBogota, impedimento, impedimentoTemporal } from './atencion.js'

export function EstadoConsulta({ consulta }) {
  if (consulta.ids) return null
  if (!consulta.error) return <p role="status">Verificando historias clínicas…</p>
  return <div><Notification message={consulta.error} /><button className="button button--secondary" onClick={consulta.reintentar}>Reintentar verificación</button></div>
}

export function BotonRegistro({ cita, ahora, historias }) {
  const navigate = useNavigate()
  const location = useLocation()
  const [aviso, setAviso] = useState('')
  const motivo = impedimento(cita, ahora, historias)
  function registrar() {
    const limite = impedimento(cita, horaBogota(), historias)
    if (limite) { setAviso(limite); return }
    navigate('/citas/' + cita.idCita + '/registrar-atencion', { state: { volver: location.pathname + location.search } })
  }
  return <div className="atencion-registro">
    <button className="button button--primary" disabled={!!motivo} onClick={registrar}>Registrar atención</button>
    {(motivo || aviso) && <small>{motivo || aviso}</small>}
  </div>
}

function RegistroAnterior({ cita, ahora }) {
  const consulta = useHistoriasDeCitas(cita.idPaciente)
  return <><EstadoConsulta consulta={consulta} /><BotonRegistro cita={cita} ahora={ahora} historias={consulta.ids} /></>
}

export default function AccionDetalleAtencion({ cita, irAtenciones }) {
  const ahora = useHoraBogota()
  const dia = cita.fechaHora.slice(0, 10)
  if (dia === diaDelReloj(ahora)) return <button className="button button--secondary" onClick={irAtenciones}>Ir a Atenciones</button>
  const motivo = impedimentoTemporal(cita, ahora)
  if (motivo) return <p className="muted">{motivo}</p>
  return <RegistroAnterior cita={cita} ahora={ahora} />
}
