import { useState } from 'react'
import { Link } from 'react-router-dom'
import PacienteCombobox from '../components/citas/PacienteCombobox.jsx'
import { fechaTexto, nombreCompleto } from '../components/citas/agenda.js'
import Notification from '../components/common/Notification.jsx'
import { MensajeCarga, TextoClinico } from './HistoriaClinicaComun.jsx'

const fechaHora = valor => fechaTexto(valor.slice(0, 10)) + ' · ' + valor.slice(11, 16)
const responsable = (id, directorio) => nombreCompleto(directorio?.medicos.get(id)) || 'Médico #' + id

function Busqueda({ consulta, params, navegar }) {
  const { pacientes, paciente, registros } = consulta
  const [busquedaDirecta, setBusquedaDirecta] = useState(0)
  function buscarId(evento) {
    evento.preventDefault()
    const idHistoria = new FormData(evento.currentTarget).get('historia').trim()
    setBusquedaDirecta(n => n + 1)
    navegar({ idHistoria })
  }
  return <section className="citas-panel hv-busqueda" aria-label="Buscar registro">
    <form onSubmit={buscarId}>
      <label className="field">ID de historia clínica
        <input key={params.get('idHistoria') ?? 'inicial'} name="historia" inputMode="numeric" autoComplete="off"
          defaultValue={params.get('idHistoria') ?? ''} placeholder="Número de registro" />
      </label>
      <button className="button button--secondary">Buscar</button>
    </form>
    <div><MensajeCarga lectura={pacientes} texto="Cargando pacientes…" />
      {pacientes.data && <PacienteCombobox key={busquedaDirecta} pacientes={pacientes.data}
        value={String(paciente?.idPaciente ?? '')} etiquetaCampo="Buscar paciente" vacio="Sin pacientes registrados"
        onChange={id => navegar(id ? { idPaciente: id } : {})} />}
    </div>
    {paciente && <div><MensajeCarga lectura={registros} texto="Consultando registros del paciente…" />
      {registros.data?.length > 0 && <label className="field">Registro del paciente
        <select value={consulta.idHistoria || ''} onChange={e => navegar(e.target.value
          ? { idPaciente: paciente.idPaciente, idHistoria: e.target.value } : { idPaciente: paciente.idPaciente })}>
          <option value="">Seleccionar atención</option>
          {registros.data.map(r => <option key={r.idHistoria} value={r.idHistoria}>#{r.idHistoria} · {fechaHora(r.fechaCreacion)}</option>)}
        </select></label>}
      {registros.data?.length === 0 && <p className="muted">Sin atenciones registradas</p>}
    </div>}
  </section>
}

function Resumen({ detalle, paciente, directorio, filas }) {
  return <section className="citas-panel hv-resumen" aria-label="Resumen del registro">
    <div><span className="muted">Registro #{detalle.idHistoria}</span>
      <h2>{nombreCompleto(paciente)}</h2><span>{paciente.tipoDocumento} {paciente.documento}</span></div>
    <span className="hv-vigente">V{detalle.versionVigente.numeroVersion} vigente</span>
    <span>Total de versiones <strong>{filas.length}</strong></span>
    <Link className="button button--primary" to={'/historias-clinicas/' + detalle.idHistoria + '/registrar-correccion'}>Registrar corrección</Link>
    <details><summary>Datos de la atención original</summary>
      <dl className="hc-datos"><div><dt>Médico responsable</dt><dd>{responsable(detalle.idMedico, directorio)}</dd></div>
        <div><dt>Fecha de creación</dt><dd>{fechaHora(detalle.fechaCreacion)}</dd></div></dl>
    </details>
  </section>
}

function LineaDeTiempo({ filas, seleccionada, directorio, seleccionar }) {
  const vigente = filas[0].numeroVersion
  return <div className="hc-paneles hv-paneles">
    <section className="citas-panel hc-panel"><h2>Línea de tiempo de versiones</h2>
      <ol className="hv-linea">{filas.map(v => <li key={v.numeroVersion} data-seleccionada={seleccionada === v}>
        <div className="hv-fila"><strong>V{v.numeroVersion}</strong>
          {v.numeroVersion === vigente && <span className="hv-vigente">Vigente</span>}
          <time dateTime={v.fechaVersion}>{fechaHora(v.fechaVersion)}</time></div>
        <p>{responsable(v.idMedicoResponsable, directorio)}</p>
        <p className="muted hv-motivo">{v.numeroVersion === 1 ? 'Registro original' : v.motivoCorreccion}</p>
        <button className="button button--secondary" aria-label={'Ver versión V' + v.numeroVersion}
          aria-pressed={seleccionada === v} onClick={() => seleccionar(v.numeroVersion)}>Ver versión</button>
      </li>)}</ol>
    </section>
    <section className="citas-panel hc-panel" aria-label="Detalle de la versión">
      <header><h2>Detalle de la versión V{seleccionada.numeroVersion}</h2>
        {seleccionada.numeroVersion === vigente && <span className="hv-vigente">Vigente</span>}</header>
      <dl className="hc-datos">
        <div><dt>Fecha y hora</dt><dd><time dateTime={seleccionada.fechaVersion}>{fechaHora(seleccionada.fechaVersion)}</time></dd></div>
        <div><dt>Médico responsable</dt><dd>{responsable(seleccionada.idMedicoResponsable, directorio)}</dd></div>
        <div><dt>{seleccionada.numeroVersion === 1 ? 'Origen' : 'Motivo de corrección'}</dt>
          <dd className="hv-motivo">{seleccionada.numeroVersion === 1 ? 'Registro original' : seleccionada.motivoCorreccion}</dd></div>
      </dl>
      <TextoClinico version={seleccionada} />
    </section>
  </div>
}

export default function HistorialVersiones({ consulta, params, setParams }) {
  const { detalle, paciente, versiones, directorio, historia, errorContexto } = consulta
  const navegar = cambios => setParams({ vista: 'versiones', ...cambios })
  const filas = versiones.data
  const desactualizado = filas?.length > 0 && filas[0].numeroVersion !== detalle?.versionVigente.numeroVersion
  const seleccionada = filas?.find(v => v.numeroVersion === Number(params.get('version'))) ?? filas?.[0]
  return <>
    <Busqueda consulta={consulta} params={params} navegar={navegar} />
    {errorContexto ? <Notification message={errorContexto} />
      : historia.estadoHttp === 404 ? <Notification message="No se encontró la historia clínica solicitada." />
      : <MensajeCarga lectura={historia} texto="Recuperando la historia clínica…" />}
    {!params.has('idHistoria') && !errorContexto && <p className="citas-panel hc-inicial">Busca un registro por ID o selecciona una atención de un paciente.</p>}
    {detalle && <>
      <MensajeCarga lectura={versiones} texto="Cargando el historial de versiones…" />
      {filas?.length === 0 && <Notification message="El registro existe, pero su historial no incluye la versión original." />}
      {desactualizado && <div><Notification message="El registro y su historial indican versiones vigentes distintas. Actualiza la consulta." />
        <button className="button button--secondary" onClick={() => { historia.reintentar(); versiones.reintentar() }}>Actualizar consulta</button></div>}
      {seleccionada && !desactualizado && <>
        <Resumen detalle={detalle} paciente={paciente} directorio={directorio.data} filas={filas} />
        {directorio.error && <MensajeCarga lectura={directorio} />}
        <LineaDeTiempo filas={filas} seleccionada={seleccionada} directorio={directorio.data}
          seleccionar={version => { const siguientes = new URLSearchParams(params); siguientes.set('version', version); setParams(siguientes) }} />
      </>}
    </>}
  </>
}
