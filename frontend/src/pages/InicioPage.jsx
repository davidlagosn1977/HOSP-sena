import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { estados, fechaTexto, nombreCompleto } from '../components/citas/agenda.js'
import { diaDelReloj, impedimento, inicioCita, pendiente } from '../components/citas/atencion.js'
import { useHistoriasDeCitas, useHoraBogota } from '../components/citas/useAtenciones.js'
import { listarCitas } from '../services/citaService.js'
import { listarMedicos } from '../services/medicoService.js'
import { obtenerPacientes } from '../services/pacienteService.js'
import './Inicio.css'

export default function InicioPage() {
  const ahora = useHoraBogota()
  const hoy = diaDelReloj(ahora)
  const historias = useHistoriasDeCitas()
  const [datos, setDatos] = useState(null)
  const [error, setError] = useState(false)
  const [intento, setIntento] = useState(0)

  useEffect(() => {
    const solicitud = new AbortController()
    Promise.all([listarCitas(solicitud.signal), obtenerPacientes(), listarMedicos(solicitud.signal)])
      .then(([citas, pacientes, medicos]) => {
        if (!pacientes?.success || ![citas, pacientes.data, medicos].every(Array.isArray)) {
          throw new Error('Respuesta de agenda inválida')
        }
        if (!solicitud.signal.aborted) setDatos({
          citas,
          pacientes: new Map(pacientes.data.map(p => [p.idPaciente, p])),
          medicos: new Map(medicos.map(m => [m.idMedico, m])),
        })
      })
      .catch(() => { if (!solicitud.signal.aborted) setError(true) })
    return () => solicitud.abort()
  }, [intento])

  const citas = datos?.citas.filter(cita => cita.fechaHora?.slice(0, 10) === hoy) ?? []
  const proximas = citas.filter(cita => pendiente(cita) && inicioCita(cita) >= ahora)
    .sort((a, b) => inicioCita(a) - inicioCita(b) || a.idCita - b.idCita)
    .slice(0, 3)
  const disponibles = citas.filter(cita => !impedimento(cita, ahora, historias.ids)).length

  const disponibilidadLista = Boolean(datos && historias.ids && !error && !historias.error)

  return <section className="inicio-page">
    <header className="page-heading inicio-cabecera">
      <div><h1>Inicio</h1><p>{fechaTexto(hoy, { dateStyle: 'full' })}</p></div>
      <Link className="button button--primary" to="/citas/agendar">＋ Agendar cita</Link>
    </header>
    <div className="inicio-paneles">
      <section className="inicio-panel">
        <h2>Agenda de hoy</h2>
        {error ? <>
          <p role="alert">No se pudo cargar la agenda.</p>
          <button className="button button--secondary" onClick={() => {
            setError(false)
            setIntento(n => n + 1)
          }}>Reintentar</button>
        </> : !datos ? <p role="status">Cargando agenda…</p> : <>
          <p className="inicio-total"><strong>{citas.length}</strong> {citas.length === 1 ? 'cita en total' : 'citas en total'}</p>
          <ul className="inicio-estados">{estados.map(estado => <li key={estado}>
            <span className="citas-badge" data-estado={estado}>
              {estado} <strong>{citas.filter(cita => cita.estado === estado).length}</strong>
            </span>
          </li>)}</ul>
          <h3>Próximas citas</h3>
          {proximas.length ? <table className="inicio-citas" aria-label="Próximas citas">
            <thead><tr><th scope="col">Hora</th><th scope="col">Paciente</th><th scope="col">Médico</th></tr></thead>
            <tbody>{proximas.map(cita => <tr key={cita.idCita}>
              <th scope="row">{cita.fechaHora.slice(11, 16)}</th>
              <td>{nombreCompleto(datos.pacientes.get(cita.idPaciente)) || 'Paciente #' + cita.idPaciente}</td>
              <td>{nombreCompleto(datos.medicos.get(cita.idMedico)) || 'Médico #' + cita.idMedico}</td>
            </tr>)}</tbody>
          </table> : <p className="inicio-mensaje muted">{citas.length ? 'No quedan próximas citas hoy.' : 'Hoy no hay citas agendadas.'}</p>}
        </>}
      </section>
      <section className="inicio-panel inicio-atenciones">
        <h2>Atenciones por registrar</h2>
        <p role="status" className="inicio-disponibilidad">
          {disponibilidadLista ? <>
            <strong>{disponibles}</strong>
            <span>{disponibles === 1 ? 'cita disponible hoy' : 'citas disponibles hoy'}</span>
          </> : error || historias.error ? 'No se pudo verificar la disponibilidad.' : 'Verificando disponibilidad…'}
        </p>
        <Link className="button button--secondary" to="/citas?vista=atenciones">Ver atenciones</Link>
      </section>
    </div>
  </section>
}
