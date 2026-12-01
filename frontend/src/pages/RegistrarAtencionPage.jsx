import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import Modal from '../components/common/Modal.jsx'
import Notification from '../components/common/Notification.jsx'
import { EstadoConsulta } from '../components/citas/RegistroAtencion.jsx'
import { useHistoriasDeCitas, useHoraBogota } from '../components/citas/useAtenciones.js'
import { horaBogota, impedimento, inicioCita } from '../components/citas/atencion.js'
import { fechaTexto, intervalo, nombreCompleto } from '../components/citas/agenda.js'
import { obtenerCita } from '../services/citaService.js'
import { obtenerMedico, listarEspecialidades } from '../services/medicoService.js'
import { obtenerPacientePorId } from '../services/pacienteService.js'
import { registrarAtencion } from '../services/historiaClinicaService.js'
import './RegistrarAtencion.css'

const codificador = new TextEncoder()
const campos = [['antecedentes', 'Antecedentes'], ['observaciones', 'Observaciones']]

function validarTexto(textos) {
  for (const [clave, etiqueta] of campos) {
    if (codificador.encode(textos[clave]).length > 65535) return etiqueta + ' supera el límite de 65.535 bytes UTF-8.'
  }
  return campos.some(([clave]) => textos[clave].trim()) ? '' : 'Escribe antecedentes u observaciones para guardar la atención.'
}

async function consultarContexto(id, signal) {
  const cita = await obtenerCita(id, signal)
  if (cita?.idCita !== id || !Number.isFinite(inicioCita(cita)) || !Number.isInteger(cita.duracionMinutos)) {
    throw new Error('No se pudo verificar la información de la cita.')
  }
  const [respuesta, medico, especialidades] = await Promise.all([
    obtenerPacientePorId(cita.idPaciente), obtenerMedico(cita.idMedico, signal), listarEspecialidades(signal),
  ])
  const paciente = respuesta?.data
  if (!respuesta?.success || paciente?.idPaciente !== cita.idPaciente || medico?.idMedico !== cita.idMedico ||
      !nombreCompleto(paciente) || !nombreCompleto(medico) || !Array.isArray(especialidades)) {
    throw new Error('No se pudo identificar al paciente o al médico de esta cita.')
  }
  return { cita, paciente: nombreCompleto(paciente), medico: nombreCompleto(medico),
    especialidad: especialidades.find(e => e.idEspecialidad === medico.idEspecialidad)?.nombre || 'Especialidad #' + medico.idEspecialidad }
}

function Resumen({ datos }) {
  const { cita, paciente, medico, especialidad } = datos
  const filas = [['ID de cita', '#' + cita.idCita], ['Paciente', paciente], ['Médico', medico], ['Especialidad', especialidad],
    ['Fecha', fechaTexto(cita.fechaHora.slice(0, 10))], ['Horario', intervalo(cita)]]
  return <section className="cita-panel"><h2>Información de la cita</h2>
    <dl className="cita-datos">{filas.map(([titulo, valor]) => <div key={titulo}><dt>{titulo}</dt><dd>{valor}</dd></div>)}
      <div><dt>Estado</dt><dd><span className="citas-badge" data-estado={cita.estado}>{cita.estado}</span></dd></div>
    </dl></section>
}

function Formulario({ cita, textos, escribir, volver, recargar, informar, verificando }) {
  const consulta = useHistoriasDeCitas(cita.idPaciente)
  const ahora = useHoraBogota()
  const navigate = useNavigate()
  const [confirmando, confirmar] = useState(false)
  const [enviando, enviar] = useState(false)
  const bloqueo = useRef(false)
  const activo = useRef(false)
  useEffect(() => { activo.current = true; return () => { activo.current = false } }, [])
  const textoInvalido = useMemo(() => validarTexto(textos), [textos])
  const motivo = verificando ? 'Revisa la información de la cita antes de reintentar.' : impedimento(cita, ahora, consulta.ids)
  function validar() {
    if (verificando) return false
    const error = impedimento(cita, horaBogota(), consulta.ids) || textoInvalido
    if (error) informar(error)
    return !error
  }
  async function guardar() {
    if (bloqueo.current || verificando) return
    if (!validar()) { confirmar(false); return }
    bloqueo.current = true
    enviar(true)
    try {
      const registro = await registrarAtencion({ idCita: cita.idCita,
        antecedentes: textos.antecedentes.trim() ? textos.antecedentes : null,
        observaciones: textos.observaciones.trim() ? textos.observaciones : null })
      if (activo.current) navigate('/historias-clinicas?idHistoria=' + registro.idHistoria, {
        replace: true, state: { avisoAtencionHasta: Date.now() + 6500 },
      })
    } catch (error) {
      if (!activo.current) return
      informar(error.message || 'No se pudo registrar la atención.')
      confirmar(false)
      enviar(false)
      bloqueo.current = false
      // Un fallo de red también puede ocurrir después del guardado. Verificar antes de reintentar.
      if (error.status !== 400) recargar()
    }
  }
  return <form className="cita-panel registro-form" onSubmit={e => { e.preventDefault(); if (!bloqueo.current && validar()) confirmar(true) }}>
    <h2>Información clínica</h2><p id="instruccion-clinica">Completa al menos uno de los dos campos.</p>
    <EstadoConsulta consulta={consulta} />
    {consulta.ids && motivo && <p role="status">{motivo}</p>}
    {campos.map(([clave, etiqueta]) => <label key={clave} className="field">{etiqueta}
      <textarea rows={6} value={textos[clave]} readOnly={!!motivo || enviando} aria-describedby="instruccion-clinica"
        onChange={e => escribir({ ...textos, [clave]: e.target.value })} /></label>)}
    {textoInvalido && (textos.antecedentes || textos.observaciones) && <p role="status">{textoInvalido}</p>}
    <div className="registro-acciones"><Link className="button button--secondary" to={volver}>Cancelar</Link>
      <button className="button button--primary" disabled={!!motivo || !!textoInvalido || enviando}>Guardar atención</button></div>
    {confirmando && <Modal compact title="Confirmar registro" busy={enviando} onClose={() => confirmar(false)} footer={<>
      <button type="button" className="button button--secondary" disabled={enviando} onClick={() => confirmar(false)}>Cancelar</button>
      <button type="button" className="button button--primary" disabled={enviando} onClick={guardar}>{enviando ? 'Guardando…' : 'Confirmar'}</button></>}>
      <p>Se registrará una nueva atención clínica para la cita #{cita.idCita}.</p>
      <p>Al guardar, la cita pasará automáticamente a Atendida. El registro original se conservará permanentemente y las correcciones posteriores crearán nuevas versiones.</p>
    </Modal>}
  </form>
}

function Registro({ id, volver }) {
  const [datos, setDatos] = useState(null)
  const [error, setError] = useState('')
  const [aviso, setAviso] = useState(null)
  const [revision, setRevision] = useState(0)
  const [textos, escribir] = useState({ antecedentes: '', observaciones: '' })
  const original = useRef(null)
  const [verificando, setVerificando] = useState(false)
  function recargar() { setVerificando(true); setError(''); setRevision(n => n + 1) }
  useEffect(() => {
    const ac = new AbortController()
    consultarContexto(id, ac.signal).then(contexto => {
      if (ac.signal.aborted) return
      if (original.current && (original.current.idPaciente !== contexto.cita.idPaciente || original.current.idMedico !== contexto.cita.idMedico)) {
        throw new Error('Cambió el paciente o el médico de la cita. Vuelve a Citas para revisar la asignación.')
      }
      original.current = contexto.cita
      setDatos({ ...contexto, revision })
      setVerificando(false)
    }).catch(e => { if (!ac.signal.aborted) setError(e.message) })
    return () => ac.abort()
  }, [id, revision])
  useEffect(() => {
    if (!aviso) return
    const timer = setTimeout(() => setAviso(null), 8000)
    return () => clearTimeout(timer)
  }, [aviso])
  return <>
    <Notification message={aviso?.mensaje} onDismiss={() => setAviso(null)} />
    {error && <div><Notification message={error} /><button className="button button--secondary" onClick={recargar}>Reintentar consulta</button></div>}
    {(!datos || verificando) && !error && <p role="status">Consultando la cita…</p>}
    {datos && <div className="cita-columnas"><Resumen datos={datos} /><Formulario key={datos.revision} verificando={verificando} cita={datos.cita} textos={textos} escribir={escribir}
        volver={volver} recargar={recargar} informar={mensaje => setAviso({ mensaje })} /></div>}
  </>
}

export default function RegistrarAtencionPage() {
  const { idCita } = useParams()
  const { state } = useLocation()
  const id = Number(idCita)
  const valido = /^\d+$/.test(idCita) && Number.isSafeInteger(id) && id > 0 && id <= 2147483647
  const volver = state?.volver || '/citas?vista=atenciones'
  return <section className="cita-wizard registro-clinico">
    <Link to={volver} className="registro-volver">← Volver a Citas</Link>
    <header className="page-heading"><div><h1>Registrar atención</h1><p>Registra la atención clínica de la cita seleccionada.</p></div></header>
    {valido ? <Registro key={id} id={id} volver={volver} /> : <Notification message="El identificador de la cita no es válido." />}
  </section>
}
