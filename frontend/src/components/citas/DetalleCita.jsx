import { useRef, useState } from 'react'
import Modal from '../common/Modal.jsx'
import Notification from '../common/Notification.jsx'
import AccionDetalleAtencion from './RegistroAtencion.jsx'
import AgendaDisponible from './AgendaDisponible.jsx'
import { actualizarCita, obtenerCita } from '../../services/citaService.js'
import { hoyAgenda } from './atencion.js'
import { usePeriodoAgenda } from './useAtenciones.js'
import { estados, fechaTexto, intervalo, modalidades } from './agenda.js'

function Boton({ children, onClick, disabled, clase = 'secondary' }) {
  return <button className={'button button--' + clase} disabled={disabled} onClick={onClick}>{children}</button>
}

export default function DetalleCita({ cita, especialidades, cerrar, guardada, recargar, irAtenciones }) {
  const [modo, setModo] = useState('ver')
  const [estado, setEstado] = useState(cita.estado)
  const [edicion, setEdicion] = useState({ motivo: cita.motivo || '', observaciones: cita.observaciones || '', tipoCita: cita.tipoCita })
  const [criterios, setCriterios] = useState(() => ({
    idPaciente: cita.idPaciente, idEspecialidad: cita.idEspecialidad || '', idCitaExcluir: cita.idCita,
    fecha: [cita.fechaHora.slice(0, 10), hoyAgenda()].sort()[1], duracionMinutos: cita.duracionMinutos,
  }))
  const [seleccion, elegir] = useState(null)
  const [revision, setRevision] = useState(0)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [obsoleta, setObsoleta] = useState(false)
  const lock = useRef(false)
  const periodo = usePeriodoAgenda()
  const [periodoAnterior, setPeriodoAnterior] = useState(periodo)
  if (periodo !== periodoAnterior) {
    setPeriodoAnterior(periodo)
    elegir(null)
    setCriterios({ ...criterios, fecha: [cita.fechaHora.slice(0, 10), hoyAgenda()].sort()[1] })
  }
  const editable = ['Programada', 'Confirmada'].includes(cita.estado)
  const pendientes = estados.filter(e => e !== cita.estado && e !== 'Programada' && e !== 'Atendida')
  const final = ['Cancelada', 'No asistió'].includes(estado)
  const fechaValida = criterios.fecha >= hoyAgenda()
  const esp = especialidades.find(e => e.idEspecialidad === Number(criterios.idEspecialidad))
  const filas = [
    ['Paciente', cita.paciente], ['Documento del paciente', cita.docPaciente], ['Médico', cita.medico],
    ['Documento del médico', cita.docMedico], ['Especialidad actual', cita.especialidad],
    ['Fecha', fechaTexto(cita.fechaHora.slice(0, 10))], ['Horario', intervalo(cita)], ['Duración', cita.duracionMinutos + ' minutos'],
    ['Modalidad', cita.tipoCita], ['Estado', cita.estado], ['Motivo', cita.motivo], ['Observaciones', cita.observaciones],
  ]
  function cambiarModo(nuevo) { setModo(nuevo); setError(''); elegir(null) }
  function refrescarAgenda() { elegir(null); setRevision(n => n + 1) }
  function criterio(k, v) { elegir(null); setCriterios(prev => ({ ...prev, [k]: v })) }
  async function guardar(cambios) {
    if (!editable || lock.current || obsoleta) return
    lock.current = true
    setBusy(true)
    setError('')
    try {
      const actual = await obtenerCita(cita.idCita)
      if (Object.keys(actual).some(k => actual[k] !== cita[k])) {
        setObsoleta(true)
        throw new Error('La cita cambió mientras la consultabas. Recarga sus detalles para continuar.')
      }
      const { fechaHora, duracionMinutos, motivo, tipoCita, estado, observaciones, idPaciente, idMedico } = actual
      await actualizarCita(cita.idCita, { fechaHora, duracionMinutos, motivo, tipoCita, estado, observaciones,
        idPaciente, idMedico, idEspecialidad: cita.idEspecialidad, ...cambios })
      guardada({ ...actual, ...cambios })
    } catch (e) {
      setError(e.message)
      if (modo === 'reprogramar' && e.status === 409) refrescarAgenda()
    } finally { lock.current = false; setBusy(false) }
  }
  return <Modal title={({ ver: 'Detalles de la cita', editar: 'Editar cita', reprogramar: 'Reprogramar cita',
    confirmar: 'Confirmar cambio de estado' })[modo] + ' #' + cita.idCita} onClose={cerrar} busy={busy} footer={<>
      <Boton disabled={busy} onClick={modo === 'ver' ? cerrar : () => cambiarModo('ver')}>{modo === 'ver' ? 'Cerrar' : 'Volver'}</Boton>
      {modo === 'editar' && <Boton clase="primary" disabled={busy || obsoleta || !cita.idEspecialidad} onClick={() =>
        guardar({ ...edicion, motivo: edicion.motivo.trim() || null, observaciones: edicion.observaciones.trim() || null })}>Guardar cambios</Boton>}
      {modo === 'reprogramar' && <Boton clase="primary" disabled={busy || obsoleta || !seleccion} onClick={() =>
        guardar({ fechaHora: seleccion.fechaHoraInicio, idMedico: seleccion.idMedico,
          idEspecialidad: seleccion.idEspecialidad, duracionMinutos: Number(criterios.duracionMinutos) })}>Guardar reprogramación</Boton>}
      {modo === 'confirmar' && <Boton clase={estado === 'Cancelada' ? 'danger' : 'primary'} disabled={busy || obsoleta} onClick={() =>
        guardar({ estado })}>{estado === 'Cancelada' ? 'Sí, cancelar cita' : 'Confirmar cambio'}</Boton>}
    </>}>
    <Notification message={error} />
    {obsoleta && <Boton onClick={recargar}>Recargar detalles</Boton>}
    {modo === 'ver' && <>
      <dl className="cita-datos">{filas.map(([k,v]) => <div key={k}><dt>{k}</dt><dd>{v || 'Sin registrar'}</dd></div>)}</dl>
      {editable && irAtenciones && <AccionDetalleAtencion cita={cita} irAtenciones={irAtenciones} />}
      {editable && <div className="citas-operaciones">
        <Boton disabled={busy || !cita.idEspecialidad} onClick={() => cambiarModo('editar')}>Editar</Boton>
        <Boton disabled={busy} onClick={() => cambiarModo('reprogramar')}>Reprogramar</Boton>
        <label className="field">Cambiar estado<select value={estado} disabled={busy} onChange={e => setEstado(e.target.value)}>
          {[cita.estado, ...pendientes].map(s => <option key={s}>{s}</option>)}</select></label>
        <Boton clase="primary" disabled={busy || obsoleta || estado === cita.estado || !cita.idEspecialidad}
          onClick={() => final ? cambiarModo('confirmar') : guardar({ estado })}>Guardar cambio</Boton>
      </div>}
    </>}
    {modo === 'confirmar' && <p>{estado === 'Cancelada' ? 'Al cancelar se liberará el horario reservado.' : 'La cita quedará como «' + estado + '».'} Este estado es definitivo.</p>}
    {modo === 'editar' && <fieldset className="form-content cita-panel" disabled={busy}>
      <label className="field">Modalidad<select value={edicion.tipoCita} onChange={e => setEdicion({ ...edicion, tipoCita: e.target.value })}>
        {modalidades.map(t => <option key={t}>{t}</option>)}</select></label>
      <label className="field">Motivo de consulta<input maxLength={255} value={edicion.motivo} onChange={e => setEdicion({ ...edicion, motivo: e.target.value })} /></label>
      <label className="field">Observaciones<textarea rows={4} value={edicion.observaciones} onChange={e => setEdicion({ ...edicion, observaciones: e.target.value })} /></label>
    </fieldset>}
    {modo === 'reprogramar' && <fieldset className="form-content" disabled={busy}>
      <p className="muted">{cita.paciente} · Reserva actual: {fechaTexto(cita.fechaHora.slice(0,10))}, {intervalo(cita)}</p>
      <div className="citas-filtros">
        <label className="field">Especialidad<select value={esp ? criterios.idEspecialidad : ''} onChange={e => criterio('idEspecialidad', e.target.value)}>
          <option value="">Selecciona una especialidad</option>{especialidades.map(e => <option key={e.idEspecialidad} value={e.idEspecialidad}>{e.nombre}</option>)}</select></label>
        <label className="field">Nueva fecha<input type="date" min={hoyAgenda()} value={criterios.fecha} onChange={e => criterio('fecha', e.target.value)} /></label>
        <label className="field">Duración<select value={criterios.duracionMinutos} onChange={e => criterio('duracionMinutos', e.target.value)}>
          {[30,60,90,120].map(n => <option key={n} value={n}>{n} minutos</option>)}</select></label>
      </div>
      {fechaValida && esp && <AgendaDisponible key={JSON.stringify([criterios, revision, periodo])} criterios={criterios}
        especialidad={esp.nombre} seleccion={seleccion} elegir={elegir} reintentar={refrescarAgenda} />}
    </fieldset>}
  </Modal>
}
