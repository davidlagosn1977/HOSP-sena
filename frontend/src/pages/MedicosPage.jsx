import { useEffect, useRef, useState } from 'react'
import { listarMedicos, listarEspecialidades, obtenerMedico, registrarMedico, actualizarMedico, desactivarMedico } from '../services/medicoService.js'
import VistasMedicos from '../components/medicos/VistasMedicos.jsx'
import MedicoTable from '../components/medicos/MedicoTable.jsx'
import MedicoForm from '../components/medicos/MedicoForm.jsx'
import MedicoDetails from '../components/medicos/MedicoDetails.jsx'
import Pagination from '../components/common/PatientPagination.jsx'
import ConfirmDialog from '../components/common/ConfirmDialog.jsx'
import Notification from '../components/common/Notification.jsx'

function useList(load) {
  const [version, setVersion] = useState(0)
  const [result, setResult] = useState(null)
  useEffect(() => {
    const controller = new AbortController()
    load(controller.signal).then(data => {
      if (!controller.signal.aborted) setResult({ version, data, error: '' })
    }).catch(error => {
      if (!controller.signal.aborted) setResult({ version, data: [], error: error.message })
    })
    return () => controller.abort()
  }, [load, version])
  return { data: result?.data ?? [], error: result?.error ?? '', loading: result?.version !== version,
    reload: () => setVersion(previous => previous + 1) }
}
const normalize = text => String(text ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()

export default function MedicosPage() {
  const list = useList(listarMedicos)
  const catalog = useList(listarEspecialidades)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('Todos')
  const [page, setPage] = useState(1)
  const [size, setSize] = useState(10)
  const [dialog, setDialog] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const lock = useRef(false)
  const detailRequest = useRef(null)
  useEffect(() => () => detailRequest.current?.abort(), [])

  const active = catalog.data.filter(e => e.estado === 'Activo')
  const names = new Map(active.map(e => [e.idEspecialidad, e.nombre]))
  const specialty = m => names.get(m.idEspecialidad) || 'Especialidad no disponible (ID ' + m.idEspecialidad + ')'
  const canForm = !catalog.loading && !catalog.error && active.length > 0
  const query = normalize(search)
  const filtered = list.data.filter(m => (status === 'Todos' || status === m.estado) &&
    [m.nombres + ' ' + m.apellidos, m.numeroDocumento, names.get(m.idEspecialidad)].some(value => normalize(value).includes(query)))
    .sort((a, b) => b.idMedico - a.idMedico)
  const current = Math.min(page, Math.max(1, Math.ceil(filtered.length / size)))
  const rows = filtered.slice((current - 1) * size, current * size)
  function close() { setDialog(null); setError('') }
  async function action(type, medico) {
    if (lock.current) return
    setError(''); setSuccess('')
    if (type === 'desactivar' || type === 'registro') { setDialog({ type, medico }); return }
    const controller = new AbortController()
    detailRequest.current = controller
    lock.current = true; setBusy(true)
    try {
      const data = await obtenerMedico(medico.idMedico, controller.signal)
      if (!controller.signal.aborted) setDialog({ type, medico: data })
    } catch (err) {
      if (!controller.signal.aborted) setError(err.message)
    } finally {
      lock.current = false
      if (!controller.signal.aborted) setBusy(false)
    }
  }
  async function save(body) {
    if (lock.current) return
    lock.current = true; setBusy(true); setError('')
    try {
      if (dialog.type === 'registro') {
        await registrarMedico(body); setPage(1); setSuccess('Médico registrado correctamente.')
      } else if (dialog.type === 'editar') {
        await actualizarMedico(dialog.medico.idMedico, body); setSuccess('Médico actualizado correctamente.')
      } else {
        await desactivarMedico(dialog.medico.idMedico); setSuccess('Médico desactivado correctamente.')
      }
      close(); list.reload()
    } catch (err) { setError(err.message) }
    finally { lock.current = false; setBusy(false) }
  }

  return <section className="patients-page" aria-labelledby="medicos-title">
    <div className="page-heading"><div><h1 id="medicos-title">Médicos</h1><p>Gestiona la información de médicos registrados en el sistema.</p></div>
      <button className="button button--primary" disabled={busy || !canForm} onClick={() => action('registro')}><span aria-hidden="true">＋</span> Registrar médico</button>
    </div>
    <VistasMedicos activa="Médicos" />
    <Notification message={success} type="success" onDismiss={() => setSuccess('')} />
    {!dialog && <Notification message={error} onDismiss={() => setError('')} />}
    {catalog.loading ? <p role="status">Cargando especialidades…</p> : catalog.error ? <div>
      <Notification message={'No se pudo cargar el catálogo de especialidades. ' + catalog.error} />
      <button className="button button--secondary" onClick={catalog.reload}>Reintentar especialidades</button>
    </div> : !active.length && <p role="status">No hay especialidades activas para registrar o editar médicos.</p>}
    {busy && !dialog && <p role="status">Consultando médico…</p>}
    <div className="patients-card">
      <div className="patients-toolbar">
        <label className="search-field"><span className="sr-only">Buscar médico por nombre, apellido, documento o especialidad</span>
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
          <input type="search" placeholder="Buscar por nombre, documento o especialidad…" value={search} onChange={e => { setSearch(e.target.value); setPage(1) }} />
        </label>
        <label className="filter-field">Estado<select value={status} onChange={e => { setStatus(e.target.value); setPage(1) }}>
          <option>Todos</option><option value="Activo">Activos</option><option value="Inactivo">Inactivos</option>
        </select></label>
      </div>
      {list.loading ? <div className="table-message" role="status">Cargando médicos…</div> : list.error ? <div className="table-message">
        <Notification message={list.error} /><button className="button button--secondary" onClick={list.reload}>Reintentar listado</button>
      </div> : !filtered.length ? <div className="table-message" role="status"><h2>{list.data.length ? 'No se encontraron coincidencias' : 'No hay médicos registrados'}</h2>
        <p>{list.data.length ? 'Revisa la búsqueda o el filtro de estado.' : 'Los médicos registrados aparecerán aquí.'}</p></div> :
        <MedicoTable medicos={rows} especialidad={specialty} busy={busy} canEdit={canForm} onAction={action} />}
      {!list.loading && !list.error && <Pagination plural="médicos" total={filtered.length} page={current} pageSize={size} onPageChange={setPage}
        onPageSizeChange={value => { setSize(value); setPage(1) }} />}
    </div>
    {dialog?.type === 'detalle' && <MedicoDetails medico={dialog.medico} especialidad={specialty(dialog.medico)} onClose={close}
      canEdit={canForm} onEdit={() => setDialog({ type: 'editar', medico: dialog.medico })} />}
    {(dialog?.type === 'registro' || dialog?.type === 'editar') && <MedicoForm medico={dialog.medico} especiales={active}
      busy={busy} error={error} onClose={close} onSave={save} />}
    {dialog?.type === 'desactivar' && <ConfirmDialog title="Desactivar médico" message={'¿Deseas desactivar a ' + dialog.medico.nombres + ' ' + dialog.medico.apellidos + '?'}
      description="El registro se conserva en el sistema y su estado cambia a Inactivo." onCancel={close} onConfirm={() => save()} busy={busy} error={error} />}
  </section>
}
