import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { hoyAgenda } from '../components/citas/atencion.js'
import { usePeriodoAgenda } from '../components/citas/useAtenciones.js'
import AgendaDisponible from '../components/citas/AgendaDisponible.jsx'
import PacienteCombobox from '../components/citas/PacienteCombobox.jsx'
import Notification from '../components/common/Notification.jsx'
import { obtenerPacientes } from '../services/pacienteService.js'
import { listarEspecialidades } from '../services/medicoService.js'
import { registrarCita } from '../services/citaService.js'
import './AgendarCita.css'

const pasos = ['Disponibilidad', 'Detalles', 'Resumen y confirmación']
const motivos = ['Chequeo preventivo', 'Consulta por síntomas o molestias', 'Valoración médica inicial',
  'Control o seguimiento', 'Revisión de resultados de exámenes', 'Evaluación o ajuste de tratamiento', 'Otro motivo']
const fechaLarga = fecha => new Intl.DateTimeFormat('es-CO', { dateStyle: 'long', timeZone: 'America/Bogota' })
  .format(new Date(fecha + 'T12:00:00-05:00'))
const nombre = persona => persona.nombres + ' ' + persona.apellidos

function Datos({ filas }) {
  return <dl className="cita-datos">{filas.map(([etiqueta, valor]) =>
    <div key={etiqueta}><dt>{etiqueta}</dt><dd>{valor}</dd></div>)}</dl>
}

export default function AgendarCitaPage() {
  const [paso, setPaso] = useState(0)
  const [catalogos, setCatalogos] = useState(null)
  const [errorCatalogos, setErrorCatalogos] = useState('')
  const [intentoCatalogos, setIntentoCatalogos] = useState(0)
  const [criterios, setCriterios] = useState(() => ({ idPaciente: '', idEspecialidad: '', fecha: hoyAgenda(), duracionMinutos: '30' }))
  const [revision, setRevision] = useState(0)
  const [seleccion, setSeleccion] = useState(null)
  const [tipo, setTipo] = useState('Presencial')
  const [categoria, setCategoria] = useState('')
  const [otro, setOtro] = useState('')
  const [observaciones, setObservaciones] = useState('')
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [creada, setCreada] = useState(null)
  const bloqueo = useRef(false)
  const titulo = useRef(null)
  const navigate = useNavigate()
  const periodo = usePeriodoAgenda()
  const [periodoAnterior, setPeriodoAnterior] = useState(periodo)
  if (periodo !== periodoAnterior) {
    setPeriodoAnterior(periodo)
    setPaso(0)
    setSeleccion(null)
    setCriterios({ ...criterios, fecha: hoyAgenda() })
  }

  useEffect(() => {
    const controller = new AbortController()
    Promise.all([obtenerPacientes(), listarEspecialidades(controller.signal)]).then(([respuesta, especialidades]) => {
      if (!respuesta?.success || !Array.isArray(respuesta.data) || !Array.isArray(especialidades)) {
        throw new Error('No se pudieron cargar los criterios de búsqueda.')
      }
      if (!controller.signal.aborted) setCatalogos({
        pacientes: respuesta.data.filter(p => p.estado === 'Activo'), especialidades,
      })
    }).catch(e => { if (!controller.signal.aborted) setErrorCatalogos(e.message) })
    return () => controller.abort()
  }, [intentoCatalogos])

  useEffect(() => { titulo.current?.focus() }, [paso, creada])

  function cambiarCriterio(event) {
    const { name, value } = event.target
    setCriterios(anterior => ({ ...anterior, [name]: value }))
    setSeleccion(null)
    setError('')
  }
  function recargarAgenda() {
    setSeleccion(null)
    setRevision(n => n + 1)
  }

  const paciente = catalogos?.pacientes.find(p => String(p.idPaciente) === criterios.idPaciente)
  const especialidad = catalogos?.especialidades.find(e => String(e.idEspecialidad) === criterios.idEspecialidad)
  const completo = paciente && especialidad && criterios.fecha >= hoyAgenda()
  const motivo = (categoria === 'Otro motivo' ? otro : categoria).trim()
  const detallesValidos = (categoria !== 'Otro motivo' || Boolean(motivo)) &&
    new TextEncoder().encode(observaciones.trim()).length <= 65535
  const filas = seleccion ? [
    ['Paciente', nombre(paciente)], ['Identificación', paciente.tipoDocumento + ' ' + paciente.documento],
    ['Especialidad', especialidad.nombre], ['Médico', nombre(seleccion)], ['Fecha', fechaLarga(criterios.fecha)],
    ['Hora', seleccion.fechaHoraInicio.slice(11, 16) + ' – ' + seleccion.fechaHoraFin.slice(11, 16)],
    ['Duración', criterios.duracionMinutos + ' minutos'],
  ] : []

  async function confirmar() {
    if (bloqueo.current || !seleccion || !detallesValidos) return
    bloqueo.current = true
    setEnviando(true)
    setError('')
    try {
      const id = await registrarCita({
        idPaciente: paciente.idPaciente, idEspecialidad: especialidad.idEspecialidad, idMedico: seleccion.idMedico,
        fechaHora: seleccion.fechaHoraInicio, duracionMinutos: Number(criterios.duracionMinutos),
        tipoCita: tipo, motivo: motivo || null, observaciones: observaciones.trim() || null, estado: 'Programada',
      })
      setCreada(id)
    } catch (e) {
      if (e.status === 409) {
        setError(e.message + ' Selecciona un horario disponible.')
        recargarAgenda()
        setPaso(0)
      } else setError(e.message)
    } finally {
      bloqueo.current = false
      setEnviando(false)
    }
  }

  if (creada !== null) return <section className="cita-wizard">
    <div className="page-heading"><h1 ref={titulo} tabIndex={-1}>Cita agendada</h1></div>
    <Notification type="success" message={'La cita #' + creada + ' quedó programada.'} />
    <Link className="button button--secondary" to="/citas">Volver a Citas</Link>
  </section>

  return <section className="cita-wizard" aria-label="Agendar cita">
    <div className="page-heading"><div><h1 ref={titulo} tabIndex={-1}>Agendar cita</h1>
      <p>{['Selecciona la disponibilidad del médico.', 'Completa los detalles de la cita.', 'Revisa los datos antes de confirmar.'][paso]}</p>
    </div></div>
    <ol className="cita-pasos" aria-label="Progreso del agendamiento">{pasos.map((texto, i) =>
      <li key={texto} aria-current={i === paso ? 'step' : undefined} data-completo={i < paso}>
        <span aria-hidden="true">{i < paso ? '✓' : i + 1}</span>{texto}</li>)}</ol>
    <Notification message={error} />
    <div hidden={paso !== 0}><div className="cita-columnas">
      <section className="cita-panel"><h2>Buscar disponibilidad</h2>
        {errorCatalogos ? <><Notification message={errorCatalogos} /><button className="button button--secondary" onClick={() => {
          setErrorCatalogos(''); setIntentoCatalogos(n => n + 1)
        }}>Reintentar</button></> : !catalogos ? <p role="status">Cargando pacientes y especialidades…</p> : <>
          <PacienteCombobox pacientes={catalogos.pacientes} value={criterios.idPaciente} onChange={idPaciente => {
            setCriterios(anterior => ({ ...anterior, idPaciente }))
            setSeleccion(null)
            setError('')
          }} />
          <label className="field">Especialidad<select required name="idEspecialidad" value={criterios.idEspecialidad} onChange={cambiarCriterio}>
            <option value="">{catalogos.especialidades.length ? 'Selecciona una especialidad' : 'Sin especialidades activas'}</option>
            {catalogos.especialidades.map(e => <option value={e.idEspecialidad} key={e.idEspecialidad}>{e.nombre}</option>)}
          </select></label>
          <label className="field">Fecha<input type="date" required min={hoyAgenda()} name="fecha" value={criterios.fecha} onChange={cambiarCriterio} /></label>
          <label className="field">Duración<select name="duracionMinutos" value={criterios.duracionMinutos} onChange={cambiarCriterio}>
            {[30, 60, 90, 120].map(n => <option value={n} key={n}>{n} minutos</option>)}
          </select></label>
        </>}
      </section>
      <section className="cita-panel"><h2>Horarios disponibles</h2><p className="muted">05:00 – 22:00 · Hora de Colombia</p>
        {completo ? <AgendaDisponible key={JSON.stringify([criterios, revision, periodo])} criterios={criterios} especialidad={especialidad.nombre}
          seleccion={seleccion} elegir={opcion => {
            setSeleccion(opcion)
            if (opcion) setError('')
          }} reintentar={recargarAgenda} /> :
          <p className="cita-empty">Selecciona paciente, especialidad y una fecha de hoy en adelante para ver los horarios.</p>}
      </section>
    </div></div>
    {paso === 1 && <div className="cita-columnas">
      <aside className="cita-panel"><h2>Datos de la cita</h2><Datos filas={filas} /></aside>
      <section className="cita-panel"><h2>Detalles de la cita</h2>
        <fieldset className="cita-modalidad"><legend>Modalidad</legend>
          {['Presencial', 'Virtual'].map(t => <label key={t}><input type="radio" name="modalidad" checked={tipo === t} onChange={() => setTipo(t)} /> {t}</label>)}
        </fieldset>
        <label className="field">Motivo de consulta (opcional)<select value={categoria} onChange={e => setCategoria(e.target.value)}>
          <option value="">Selecciona un motivo</option>{motivos.map(m => <option key={m}>{m}</option>)}
        </select></label>
        {categoria === 'Otro motivo' && <label className="field">Especifica el motivo<input required maxLength={255} value={otro} onChange={e => setOtro(e.target.value)} /></label>}
        <label className="field">Observaciones (opcional)<textarea rows={5} value={observaciones} onChange={e => setObservaciones(e.target.value)} /></label>
        {new TextEncoder().encode(observaciones.trim()).length > 65535 && <p role="alert">Reduce la extensión de las observaciones.</p>}
      </section>
    </div>}
    {paso === 2 && <section className="cita-panel cita-resumen"><div className="cita-sello" aria-hidden="true">
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18m-13 5 3 3 5-6"/></svg>
    </div><h2>Resumen de la cita</h2><Datos filas={[...filas, ['Modalidad', tipo], ['Motivo', motivo || 'Sin especificar'],
      ['Observaciones', observaciones.trim() || 'Sin observaciones']]} /></section>}
    <footer className="cita-acciones">
      <button className="button button--secondary" disabled={enviando} onClick={() => {
        setError('')
        if (paso) setPaso(paso - 1)
        else navigate('/citas')
      }}>{['Cancelar', 'Volver', 'Volver para editar'][paso]}</button>
      <button className="button button--primary" disabled={enviando || !seleccion || (paso > 0 && !detallesValidos)}
        onClick={() => paso === 2 ? confirmar() : setPaso(paso + 1)}>
        {enviando ? 'Guardando…' : ['Continuar', 'Siguiente', 'Confirmar cita'][paso]}
      </button>
    </footer>
  </section>
}
