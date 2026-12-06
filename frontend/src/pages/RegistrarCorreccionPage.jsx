import { Link, useParams } from 'react-router-dom'
import Modal from '../components/common/Modal.jsx'
import Notification from '../components/common/Notification.jsx'
import { fechaTexto, nombreCompleto } from '../components/citas/agenda.js'
import { MensajeCarga } from './HistoriaClinicaComun.jsx'
import { useBorradorCorreccion, useContextoCorreccion } from './useCorreccionClinica.js'
import './RegistrarCorreccion.css'

const campos = [['antecedentes', 'Antecedentes'], ['observaciones', 'Observaciones']]

function Comparacion({ historia, paciente, medicos, especialidades, volver }) {
  const version = historia.versionVigente
  const medico = medicos.find(m => m.idMedico === version.idMedicoResponsable)
  const nombreMedico = nombreCompleto(medico) || 'Médico #' + version.idMedicoResponsable
  const especialidad = especialidades?.find(e => e.idEspecialidad === medico?.idEspecialidad)?.nombre
  const b = useBorradorCorreccion(historia, medicos, volver)
  const filas = [['Registro', '#' + historia.idHistoria], ['Versión vigente', 'V' + version.numeroVersion],
    ['Fecha de la versión', fechaTexto(version.fechaVersion.slice(0, 10)) + ' · ' + version.fechaVersion.slice(11, 16)],
    ['Médico de referencia', nombreMedico], ['Especialidad', especialidad || 'Sin información']]
  return <>
    <section className="citas-panel hc-resumen" aria-label="Resumen del registro">
      <div><h2>{nombreCompleto(paciente)}</h2><span>{paciente.tipoDocumento} {paciente.documento}</span></div>
      <dl className="hc-datos">{filas.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
    </section>
    <div className="correccion-paneles">
      <section className="cita-panel correccion-referencia" aria-label="Versión vigente">
        <h2>Versión vigente · V{version.numeroVersion}</h2>
        <div><h3>Médico responsable</h3><p>{nombreMedico}</p></div>
        <div><h3>Motivo de corrección</h3><p>{version.numeroVersion === 1 ? 'Registro original' : version.motivoCorreccion}</p></div>
        {campos.map(([k, titulo]) => <div key={k}><h3>{titulo}</h3><p>{version[k] || 'Sin información consignada.'}</p></div>)}
      </section>
      <form id="correccion" className="cita-panel correccion-form" onSubmit={b.solicitar}>
        <h2>Nueva versión · V{version.numeroVersion + 1} <small>provisional</small></h2>
        <label className="field">Médico responsable
          <select required value={b.form.idMedicoResponsable} disabled={b.enviando} onChange={e => b.editar('idMedicoResponsable', e.target.value)}>
            <option value="">Selecciona el médico responsable</option>
            {medicos.map(m => <option key={m.idMedico} value={m.idMedico}>{nombreCompleto(m) || 'Médico #' + m.idMedico}</option>)}
          </select></label>
        <label className="field">Motivo de corrección
          <textarea required rows={2} value={b.form.motivoCorreccion} readOnly={b.enviando} onChange={e => b.editar('motivoCorreccion', e.target.value)} />
        </label>
        {campos.map(([k, titulo]) => <div key={k} className="field">
          <div className="correccion-etiqueta"><label htmlFor={'nuevo-' + k}>{titulo}</label>
            <button type="button" className="button button--secondary" aria-label={'Limpiar ' + k} disabled={!b.form[k] || b.enviando}
              onClick={() => b.editar(k, '')}>Limpiar</button></div>
          <textarea id={'nuevo-' + k} rows={5} value={b.form[k]} readOnly={b.enviando} onChange={e => b.editar(k, e.target.value)} />
        </div>)}
      </form>
    </div>
    <Notification message={b.error} />
    <div className="correccion-acciones">{b.invalido && <span role="status" className="muted">{b.invalido}</span>}
      <Link className="button button--secondary" to={volver}>Cancelar</Link>
      <button className="button button--primary" form="correccion" disabled={!!b.invalido || b.enviando || b.baseCambio}>Guardar corrección</button></div>
    {b.confirmando && <Modal compact title="Confirmar corrección" busy={b.enviando} onClose={() => b.confirmar(false)} footer={<>
      <button type="button" className="button button--secondary" disabled={b.enviando} onClick={() => b.confirmar(false)}>Cancelar</button>
      <button type="button" className="button button--primary" disabled={b.enviando} onClick={b.guardar}>{b.enviando ? 'Guardando…' : 'Confirmar'}</button></>}>
      <p>Se creará una nueva versión permanente de la historia #{historia.idHistoria}. Pasará a ser la vigente. El registro original y todas las versiones anteriores conservarán su contenido y seguirán disponibles para consulta.</p>
    </Modal>}
    {b.salida.state === 'blocked' && !b.enviando && <Modal compact title="¿Descartar los cambios?" onClose={b.salida.reset} footer={<>
      <button className="button button--secondary" onClick={b.salida.reset}>Seguir editando</button>
      <button className="button button--danger" onClick={b.salida.proceed}>Descartar y salir</button></>}>
      <p>La corrección todavía no se ha guardado.</p>
    </Modal>}
  </>
}

function Contenido({ id, volver }) {
  const { historia, paciente, medicos, especialidades } = useContextoCorreccion(id)
  return <>
    <MensajeCarga lectura={historia} texto="Cargando la versión vigente…" />
    <MensajeCarga lectura={paciente} texto="Consultando el paciente…" />
    <MensajeCarga lectura={medicos} texto="Consultando los médicos…" />
    {historia.data && paciente.data && medicos.data && <Comparacion historia={historia.data} paciente={paciente.data}
      medicos={medicos.data} especialidades={especialidades.data} volver={volver} />}
  </>
}

export default function RegistrarCorreccionPage() {
  const { idHistoria } = useParams()
  const id = Number(idHistoria)
  const valido = /^\d+$/.test(idHistoria) && Number.isSafeInteger(id) && id > 0 && id <= 2147483647
  const volver = '/historias-clinicas?vista=versiones' + (valido ? '&idHistoria=' + id : '')
  return <section className="hc-page">
    <Link className="registro-volver" to={volver}>← Volver al historial de versiones</Link>
    <header className="page-heading"><div><h1>Registrar corrección</h1><p>Prepara la nueva versión a partir del registro vigente.</p></div></header>
    {valido ? <Contenido key={id} id={id} volver={volver} /> : <Notification message="El identificador de la historia clínica no es válido." />}
  </section>
}
