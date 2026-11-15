import { useCallback, useEffect, useRef, useState } from 'react'
import { obtenerPacientes, obtenerPacientePorId, desactivarPaciente } from '../services/pacienteService.js'
import PatientTable from '../components/common/PatientTable.jsx'
import PatientPagination from '../components/common/PatientPagination.jsx'
import PatientForm from '../components/common/PatientForm.jsx'
import PatientDetails from '../components/common/PatientDetails.jsx'
import PatientEditForm from '../components/common/PatientEditForm.jsx'
import ConfirmDialog from '../components/common/ConfirmDialog.jsx'
import Notification from '../components/common/Notification.jsx'

export default function PacientesPage() {
  const [pacientes, setPacientes] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [mostrarFormulario, setMostrarFormulario] = useState(false)
  const [modal, setModal] = useState(null)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState('')
  const [notification, setNotification] = useState('')
  const [busqueda, setBusqueda] = useState('')
  const [filtroEstado, setFiltroEstado] = useState('Todos')
  const [pagina, setPagina] = useState(1)
  const [cantidadPorPagina, setCantidadPorPagina] = useState(10)
  const listRequest = useRef(0)
  const actionRequest = useRef(0)
  const actionLock = useRef(false)

  const cargarPacientes = useCallback(async () => {
    const request = ++listRequest.current
    setLoading(true); setError('')
    try {
      const respuesta = await obtenerPacientes()
      if (request === listRequest.current) setPacientes(respuesta.data)
    } catch (error) {
      console.error(error)
      if (request === listRequest.current) setError(error.message || 'No se pudieron consultar los pacientes.')
    } finally {
      if (request === listRequest.current) setLoading(false)
    }
  }, [])

  useEffect(() => {
    const start = window.setTimeout(cargarPacientes, 0)
    return () => { window.clearTimeout(start); listRequest.current += 1; actionRequest.current += 1 }
  }, [cargarPacientes])

  async function abrirPaciente(id, type) {
    if (actionLock.current) return
    actionLock.current = true
    const request = ++actionRequest.current
    setBusy(true); setActionError('')
    try {
      const respuesta = await obtenerPacientePorId(id)
      if (request !== actionRequest.current) return
      if (type === 'edit') setMostrarFormulario(false)
      setModal({ type, patient: respuesta.data })
    } catch (error) {
      console.error(error)
      if (request === actionRequest.current) setActionError(error.message || 'No se pudo consultar el paciente.')
    } finally {
      actionLock.current = false
      if (request === actionRequest.current) setBusy(false)
    }
  }

  function completed(message) {
    setModal(null); setMostrarFormulario(false); setActionError(''); setNotification(message)
    cargarPacientes()
  }

  async function confirmarDesactivacion() {
    if (actionLock.current) return
    actionLock.current = true; setBusy(true); setActionError('')
    try {
      await desactivarPaciente(modal.patient.idPaciente)
      completed('Paciente desactivado correctamente.')
    } catch (error) {
      console.error(error); setActionError(error.message || 'No se pudo desactivar el paciente.')
    } finally { actionLock.current = false; setBusy(false) }
  }

  function closeModal() { setModal(null); setActionError('') }
  const pacientesOrdenados = [...pacientes].sort((a, b) => b.idPaciente - a.idPaciente)
  const pacientesFiltrados = pacientesOrdenados.filter((paciente) => {
    const normalizar = valor => String(valor ?? '').normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim()
    const terminos = normalizar(busqueda).split(' ').filter(Boolean)
    const campos = [`${paciente.nombres} ${paciente.apellidos}`, paciente.documento].map(normalizar)
    const coincideBusqueda = terminos.every(termino => campos.some(campo => campo.includes(termino)))
    return coincideBusqueda && (filtroEstado === 'Todos' || paciente.estado === filtroEstado)
  })

  const totalPaginas = Math.max(1, Math.ceil(pacientesFiltrados.length / cantidadPorPagina))
  const paginaActual = Math.min(pagina, totalPaginas)
  if (pagina !== paginaActual) setPagina(paginaActual)
  const pacientesVisibles = pacientesFiltrados.slice((paginaActual - 1) * cantidadPorPagina, paginaActual * cantidadPorPagina)

  return <section className="patients-page" aria-labelledby="patients-title">
    <div className="page-heading"><div><h1 id="patients-title">Pacientes</h1><p>Gestiona y consulta la información de tus pacientes.</p></div>
      <button className="button button--primary" disabled={busy} onClick={() => { setActionError(''); setNotification(''); setMostrarFormulario(true) }}><span aria-hidden="true">＋</span> Registrar paciente</button>
    </div>
    <nav className="breadcrumb" aria-label="Ubicación"><span>Pacientes</span>{mostrarFormulario && <><span aria-hidden="true">›</span><span aria-current="page">Registrar paciente</span></>}</nav>
    <Notification message={notification} type="success" onDismiss={() => setNotification('')} />
    {!modal && !mostrarFormulario && <Notification message={actionError} onDismiss={() => setActionError('')} />}
    {busy && !modal && !mostrarFormulario && <p role="status">Consultando paciente…</p>}
    <div className="patients-card">
      <div className="patients-toolbar">
        <label className="search-field"><span className="sr-only">Buscar paciente por nombre, apellido o documento</span>
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
          <input type="search" placeholder="Buscar por nombre, apellido o documento…" value={busqueda} onChange={(event) => { setBusqueda(event.target.value); setPagina(1) }} />
        </label>
        <label className="filter-field">Estado<select value={filtroEstado} onChange={(event) => { setFiltroEstado(event.target.value); setPagina(1) }}>
          <option value="Todos">Todos</option><option value="Activo">Activos</option><option value="Inactivo">Inactivos</option>
        </select></label>
      </div>
      {loading ? <div className="table-message" role="status">Cargando pacientes…</div> : error ? <div className="table-message">
        <Notification message={error} /><button className="button button--secondary" onClick={cargarPacientes}>Reintentar</button>
      </div> : pacientesFiltrados.length === 0 ? <div className="table-message" role="status"><h2>No se encontraron pacientes</h2><p>Revisa la búsqueda y el filtro, o registra un paciente.</p></div> :
        <PatientTable pacientes={pacientesVisibles} busy={busy} onVerPaciente={(id) => abrirPaciente(id, 'details')}
          onEditarPaciente={(id) => abrirPaciente(id, 'edit')} onDesactivarPaciente={(id) => { setActionError(''); setModal({ type: 'deactivate', patient: pacientes.find((patient) => patient.idPaciente === id) }) }} />}
      {!loading && !error && <PatientPagination total={pacientesFiltrados.length} page={paginaActual} pageSize={cantidadPorPagina}
        onPageChange={setPagina} onPageSizeChange={(size) => { setCantidadPorPagina(size); setPagina(1) }} />}
    </div>
    {mostrarFormulario && <PatientForm hidden={!!modal} consulting={busy} consultationError={actionError}
      onPacienteRegistrado={() => { setPagina(1); completed('Paciente registrado correctamente.') }}
      onCancelar={() => { setMostrarFormulario(false); setActionError('') }} onVerPaciente={(id) => abrirPaciente(id, 'details')} />}
    {modal?.type === 'details' && <PatientDetails patient={modal.patient} onClose={closeModal} returnToForm={mostrarFormulario}
      onEdit={() => abrirPaciente(modal.patient.idPaciente, 'edit')} busy={busy} error={actionError} />}
    {modal?.type === 'edit' && <PatientEditForm patient={modal.patient} onClose={closeModal} onSaved={() => completed('Paciente actualizado correctamente.')} />}
    {modal?.type === 'deactivate' && <ConfirmDialog title="Desactivar paciente"
      message={`¿Deseas desactivar a ${modal.patient.nombres} ${modal.patient.apellidos}?`}
      description="El paciente permanecerá registrado en el sistema, pero su estado cambiará a Inactivo."
      onCancel={closeModal} onConfirm={confirmarDesactivacion} busy={busy} error={actionError} />}
  </section>
}
