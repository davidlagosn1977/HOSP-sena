import { useEffect, useState } from 'react'
import { useLocation, useSearchParams } from 'react-router-dom'
import Modal from '../components/common/Modal.jsx'
import Notification from '../components/common/Notification.jsx'
import PacienteCombobox from '../components/citas/PacienteCombobox.jsx'
import { fechaTexto, hoyColombia, nombreCompleto } from '../components/citas/agenda.js'
import useConsultaClinica from './useConsultaClinica.js'
import HistorialVersiones from './HistorialVersiones.jsx'
import { MensajeCarga, TextoClinico } from './HistoriaClinicaComun.jsx'
import './HistoriaClinica.css'

const fecha = valor => valor ? fechaTexto(valor.slice(0, 10), { dateStyle: 'long' }) : 'Sin información'

function edadTexto(nacimiento) {
  if (!nacimiento) return 'Sin información'
  const hoy = hoyColombia()
  const edad = Number(hoy.slice(0, 4)) - Number(nacimiento.slice(0, 4)) -
    Number(hoy.slice(5) < nacimiento.slice(5, 10))
  return edad >= 0 ? edad + (edad === 1 ? ' año' : ' años') : 'Sin información'
}

function profesional(registro, directorio) {
  const medico = directorio?.medicos.get(registro.idMedico)
  return {
    medico: nombreCompleto(medico) || 'Médico #' + registro.idMedico,
    especialidad: directorio?.especialidades.get(medico?.idEspecialidad),
  }
}

function AvisoRegistro({ hasta, mensaje }) {
  const [visible, setVisible] = useState(() => hasta > Date.now())
  useEffect(() => {
    if (!visible) return
    const timer = setTimeout(() => setVisible(false), Math.max(0, hasta - Date.now()))
    return () => clearTimeout(timer)
  }, [hasta, visible])
  return visible && <Notification type="success" message={mensaje} onDismiss={() => setVisible(false)} />
}

function Dato({ titulo, children }) {
  return <div><dt>{titulo}</dt><dd>{children}</dd></div>
}

function ResumenPaciente({ paciente, registros }) {
  const primera = registros.data?.at(-1)
  return <section className="citas-panel hc-resumen" aria-label="Resumen del paciente">
    <div><h2>{nombreCompleto(paciente)}</h2><span>{paciente.tipoDocumento} {paciente.documento}</span></div>
    <dl className="hc-datos">
      <Dato titulo="Fecha de nacimiento">{fecha(paciente.fechaNacimiento)}</Dato>
      <Dato titulo="Edad">{edadTexto(paciente.fechaNacimiento)}</Dato>
      <Dato titulo="Género">{paciente.genero || 'Sin información'}</Dato>
      <Dato titulo="Primera atención registrada">{primera ? fecha(primera.fechaCreacion)
        : registros.data ? 'Sin atenciones registradas' : registros.error ? 'No disponible' : 'Consultando…'}</Dato>
    </dl>
  </section>
}

function PanelConsulta({ consulta, elegir, verVersiones }) {
  const { paciente, detalle, registros, historia, directorio, idHistoria } = consulta
  const [historiaModal, setHistoriaModal] = useState(null)
  const responsable = detalle && profesional(detalle, directorio.data)
  return <div className="hc-paneles">
    <section className="citas-panel hc-panel"><header><h2>Información clínica</h2>
      {detalle && <span className="hc-version">Versión vigente V{detalle.versionVigente.numeroVersion}</span>}
    </header>
      {detalle ? <>
        <dl className="hc-datos">
          <Dato titulo="Registro">#{detalle.idHistoria}</Dato>
          <Dato titulo="Fecha de creación">{fecha(detalle.fechaCreacion)}</Dato>
        </dl>
        <TextoClinico version={detalle.versionVigente} />
      </> : idHistoria ? <MensajeCarga lectura={historia} texto="Cargando la versión vigente…" />
        : <p className="muted">Selecciona una atención para consultar su información.</p>}
    </section>
    <section className="citas-panel hc-panel"><h2>Registros clínicos</h2>
      <MensajeCarga lectura={registros} texto="Consultando los registros del paciente…" />
      {registros.data?.length === 0 && <p className="muted">Sin atenciones registradas</p>}
      {registros.data?.length > 0 && <>
        <ul className="hc-registros" aria-label="Atenciones, más recientes primero">
          {registros.data.map(r => {
            const { medico, especialidad } = profesional(r, directorio.data)
            const seleccionado = r.idHistoria === idHistoria
            return <li key={r.idHistoria}><button type="button" aria-pressed={seleccionado} onClick={() => elegir(r)}>
              <span><strong>#{r.idHistoria}{especialidad && ' · ' + especialidad}</strong>
                <span>{fecha(r.fechaCreacion)}</span><span>{medico}</span></span>
              <small>V{seleccionado && detalle ? detalle.versionVigente.numeroVersion : r.numeroVersionVigente}</small>
            </button></li>
          })}
        </ul>
        <div className="hc-acciones">
          <button className="button button--secondary" disabled={!detalle} onClick={() => setHistoriaModal(detalle.idHistoria)}>Ver detalles</button>
          <button className="button button--secondary" disabled={!detalle} onClick={verVersiones}>Ver versiones</button>
        </div>
        {directorio.error && <MensajeCarga lectura={directorio} />}
      </>}
    </section>
    {detalle && historiaModal === detalle.idHistoria && <Modal title={'Historia clínica #' + detalle.idHistoria} onClose={() => setHistoriaModal(null)}>
      <dl className="hc-datos hc-detalles">
        <Dato titulo="Cita asociada">#{detalle.idCita}</Dato>
        <Dato titulo="Paciente">{nombreCompleto(paciente)}</Dato>
        <Dato titulo="Médico de la atención">{responsable.medico}</Dato>
        <Dato titulo="Especialidad del médico">{responsable.especialidad || 'Sin información'}</Dato>
        <Dato titulo="Fecha de creación">{fecha(detalle.fechaCreacion)}</Dato>
        <Dato titulo="Versión vigente">V{detalle.versionVigente.numeroVersion}</Dato>
      </dl>
      <TextoClinico version={detalle.versionVigente} />
    </Modal>}
  </div>
}

export default function HistoriaClinicaPage() {
  const [params, setParams] = useSearchParams()
  const { state } = useLocation()
  const consulta = useConsultaClinica(params)
  const { pacientes, paciente, historia, registros, errorContexto, idHistoria } = consulta
  const versiones = params.get('vista') === 'versiones'
  function pestaña(abrirVersiones) {
    const siguientes = new URLSearchParams(params)
    if (abrirVersiones) siguientes.set('vista', 'versiones')
    else {
      siguientes.delete('vista')
      siguientes.delete('version')
    }
    setParams(siguientes)
  }
  return <section className="hc-page">
    <header className="page-heading"><div><h1>Historia clínica</h1><p>Consulta las atenciones registradas de cada paciente.</p></div></header>
    <div className="cita-segmentos citas-vistas" role="group" aria-label="Vistas de historia clínica">
      <button aria-pressed={!versiones} onClick={() => pestaña(false)}>Historia clínica</button>
      <button aria-pressed={versiones} onClick={() => pestaña(true)}>Historial de versiones</button>
    </div>
    <AvisoRegistro key={state?.avisoCorreccionHasta ?? state?.avisoAtencionHasta ?? 0}
      hasta={state?.avisoCorreccionHasta ?? state?.avisoAtencionHasta}
      mensaje={state?.avisoCorreccionHasta ? 'Corrección registrada correctamente' : 'Atención registrada correctamente'} />
    {versiones ? <HistorialVersiones consulta={consulta} params={params} setParams={setParams} /> : <>
      <section className="citas-panel hc-busqueda">
        <MensajeCarga lectura={pacientes} texto="Cargando pacientes…" />
        {pacientes.data && <PacienteCombobox pacientes={pacientes.data} value={String(paciente?.idPaciente ?? '')}
          etiquetaCampo="Buscar paciente" vacio="Sin pacientes registrados"
          onChange={id => setParams(id ? { idPaciente: id } : {})} />}
      </section>
      {errorContexto && <Notification message={errorContexto} />}
      {!paciente && !errorContexto && <MensajeCarga lectura={historia} texto="Recuperando la historia clínica…" />}
      {!paciente && !errorContexto && !idHistoria && !params.has('idPaciente') && pacientes.data &&
        <p className="citas-panel hc-inicial">Busca y selecciona un paciente para consultar sus atenciones.</p>}
      {paciente && !errorContexto && <>
        <ResumenPaciente paciente={paciente} registros={registros} />
        <PanelConsulta key={paciente.idPaciente} consulta={consulta}
          elegir={r => setParams({ idPaciente: String(paciente.idPaciente), idHistoria: String(r.idHistoria) })}
          verVersiones={() => pestaña(true)} />
      </>}
    </>}
  </section>
}
