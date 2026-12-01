import { useEffect, useRef, useState } from 'react'
import VistasMedicos from '../components/medicos/VistasMedicos.jsx'
import Modal from '../components/common/Modal.jsx'
import Notification from '../components/common/Notification.jsx'
import Pagination from '../components/common/PatientPagination.jsx'
import { consultarCatalogo, guardarEspecialidad } from '../services/especialidadService.js'
import '../components/common/PatientTable.css'
import './Especialidades.css'

const nueva = { nombre: '', descripcion: '', estado: 'Activo' }
const etiquetaEstado = estado => estado === 'Activo' ? 'Activa' : 'Inactiva'
const normalizar = texto => texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim()

export default function EspecialidadesPage() {
  const [lista, setLista] = useState(null)
  const [errorCarga, setErrorCarga] = useState('')
  const [revision, setRevision] = useState(0)
  const [busqueda, setBusqueda] = useState('')
  const [estado, setEstado] = useState('')
  const [pagina, setPagina] = useState(1)
  const [porPagina, setPorPagina] = useState(10)
  const [detalle, setDetalle] = useState(null)
  const [form, setForm] = useState(null)
  const [error, setError] = useState('')
  const [aviso, setAviso] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const enviando = useRef(false)

  useEffect(() => {
    const ac = new AbortController()
    consultarCatalogo(ac.signal).then(datos => {
      if (!Array.isArray(datos)) throw new Error('No se pudo leer el catálogo.')
      if (!ac.signal.aborted) setLista(datos)
    }).catch(e => { if (!ac.signal.aborted) setErrorCarga(e.message) })
    return () => ac.abort()
  }, [revision])

  function abrir(fila) {
    setError('')
    setAviso('')
    setForm({ ...fila, descripcion: fila.descripcion ?? '' })
  }

  async function guardar(evento) {
    evento.preventDefault()
    if (enviando.current) return
    const nombre = form.nombre.trim()
    if (!nombre) { setError('El nombre es obligatorio.'); return }
    enviando.current = true
    setOcupado(true)
    setError('')
    try {
      const resultado = await guardarEspecialidad(form.idEspecialidad, {
        nombre, descripcion: form.descripcion.trim() || null, estado: form.estado,
      })
      setLista(prev => [...prev.filter(e => e.idEspecialidad !== resultado.idEspecialidad), resultado]
        .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')))
      setForm(null)
      setAviso(form.idEspecialidad ? 'Especialidad actualizada correctamente.' : 'Especialidad registrada correctamente.')
    } catch (e) {
      setError(e.message)
    } finally {
      enviando.current = false
      setOcupado(false)
    }
  }

  function cambiar(evento) {
    const { name, value } = evento.target
    setForm(prev => ({ ...prev, [name]: value }))
  }

  const consulta = normalizar(busqueda)
  const filtradas = (lista ?? []).filter(especialidad =>
    (!estado || estado === especialidad.estado) && normalizar(especialidad.nombre).includes(consulta))
  const paginaActual = Math.min(pagina, Math.max(1, Math.ceil(filtradas.length / porPagina)))
  const inicio = (paginaActual - 1) * porPagina
  const visibles = filtradas.slice(inicio, inicio + porPagina)

  return <section className="patients-page">
    <header className="page-heading">
      <h1>Especialidades</h1>
      <button className="button button--primary" disabled={!lista} onClick={() => abrir(nueva)}>Registrar especialidad</button>
    </header>
    <VistasMedicos activa="Especialidades" />
    <Notification type="success" message={aviso} onDismiss={() => setAviso('')} />
    <div className="patients-card">
      <div className="patients-toolbar">
        <label className="search-field">
          <span className="sr-only">Buscar especialidad por nombre</span>
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
          <input type="search" placeholder="Buscar por nombre…" value={busqueda} onChange={e => {
            setBusqueda(e.target.value)
            setPagina(1)
          }} />
        </label>
        <label className="filter-field">Estado<select value={estado} onChange={e => {
          setEstado(e.target.value)
          setPagina(1)
        }}>
          <option value="">Todas</option>
          <option value="Activo">Activas</option>
          <option value="Inactivo">Inactivas</option>
        </select></label>
      </div>
      {errorCarga ? <div className="table-message">
        <Notification message={errorCarga} />
        <button className="button button--secondary" onClick={() => {
          setErrorCarga('')
          setRevision(n => n + 1)
        }}>Reintentar</button>
      </div> : !lista ? <p className="table-message" role="status">Cargando especialidades…</p> :
        !filtradas.length ? <p className="table-message" role="status">
          {lista.length ? 'No se encontraron coincidencias.' : 'Todavía no hay especialidades registradas.'}
        </p> :
          <div className="patient-table-scroll" role="region" aria-label="Catálogo de especialidades" tabIndex={0}>
            <table className="patient-table especialidades-table">
              <colgroup><col className="especialidades-nombre" /><col /><col className="especialidades-estado" /><col className="especialidades-acciones" /></colgroup>
              <thead><tr>{['Nombre', 'Descripción', 'Estado', 'Acciones'].map(t =>
                <th key={t} scope="col">{t}</th>)}</tr></thead>
              <tbody>{visibles.map(e => <tr key={e.idEspecialidad}>
                <td className="patient-name">{e.nombre}</td>
                <td><span className="especialidades-resumen">{e.descripcion || 'Sin descripción'}</span></td>
                <td><span className={'status-badge ' + e.estado.toLowerCase()}>{etiquetaEstado(e.estado)}</span></td>
                <td><div className="table-actions">
                  <button type="button" className="button button--secondary" aria-label={'Visualizar ' + e.nombre} onClick={() => setDetalle(e)}>Visualizar</button>
                  <button type="button" className="button button--secondary" aria-label={'Editar ' + e.nombre} onClick={() => abrir(e)}>Editar</button>
                </div></td>
              </tr>)}</tbody>
            </table>
          </div>}
      {lista && <Pagination plural="especialidades" total={filtradas.length} page={paginaActual} pageSize={porPagina}
        onPageChange={setPagina} onPageSizeChange={valor => {
          setPorPagina(valor)
          setPagina(1)
        }} />}
    </div>
    {detalle && <Modal compact title={detalle.nombre} onClose={() => setDetalle(null)}
      footer={<button type="button" className="button button--secondary" onClick={() => setDetalle(null)}>Cerrar</button>}>
      <h3 className="especialidades-detalle-titulo">Descripción</h3>
      <p className="especialidades-detalle-texto">{detalle.descripcion || 'Sin descripción'}</p>
    </Modal>}
    {form && <Modal compact title={form.idEspecialidad ? 'Editar especialidad' : 'Registrar especialidad'}
      busy={ocupado} onClose={() => setForm(null)} footer={<>
        <button className="button button--secondary" disabled={ocupado} onClick={() => setForm(null)}>Cancelar</button>
        <button className="button button--primary" type="submit" form="form-especialidad" disabled={ocupado}>{ocupado ? 'Guardando…' : 'Guardar'}</button>
      </>}>
      <form id="form-especialidad" onSubmit={guardar}>
        <Notification message={error} />
        <label className="field">Nombre<input name="nombre" required maxLength={100} value={form.nombre} disabled={ocupado} onChange={cambiar} /></label>
        <label className="field">Descripción<textarea className="especialidad-descripcion" rows={3} name="descripcion" maxLength={255} value={form.descripcion} disabled={ocupado} onChange={cambiar} /></label>
        <label className="field">Estado<select name="estado" value={form.estado} disabled={ocupado} onChange={cambiar}>
          <option value="Activo">Activa</option><option value="Inactivo">Inactiva</option>
        </select></label>
      </form>
    </Modal>}
  </section>
}
