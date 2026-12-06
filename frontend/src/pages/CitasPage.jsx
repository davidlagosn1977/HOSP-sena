import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { listarCitas, obtenerCita } from '../services/citaService.js'
import { obtenerPacientes } from '../services/pacienteService.js'
import { listarMedicos, listarEspecialidades } from '../services/medicoService.js'
import CalendarioCitas from '../components/citas/CalendarioCitas.jsx'
import SelectorVistas from '../components/common/SelectorVistas.jsx'
import Atenciones from '../components/citas/Atenciones.jsx'
import DetalleCita from '../components/citas/DetalleCita.jsx'
import { estados, modalidades, fechaTexto, nombreCompleto } from '../components/citas/agenda.js'
import Pagination from '../components/common/PatientPagination.jsx'
import Notification from '../components/common/Notification.jsx'
import '../components/common/PatientTable.css'
import './AgendarCita.css'
import './Citas.css'

const limpiar = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
const vacios = { texto: '', estado: '', modalidad: '', especialidad: '', medico: '', desde: '', hasta: '' }
const indice = (lista, clave) => new Map(lista.map(item => [item[clave], item]))
const documento = (tipo, numero) => [tipo, numero].filter(Boolean).join(' ')
function completar(c, datos) {
  const p = datos.pacientes.get(c.idPaciente), m = datos.medicos.get(c.idMedico)
  return { ...c, paciente: nombreCompleto(p) || 'Paciente #' + c.idPaciente,
    medico: nombreCompleto(m) || 'Médico #' + c.idMedico, idEspecialidad: m?.idEspecialidad,
    especialidad: datos.especialidades.get(m?.idEspecialidad)?.nombre || (m ? 'Especialidad #' + m.idEspecialidad : 'Sin información'),
    docPaciente: documento(p?.tipoDocumento, p?.documento), docMedico: documento(m?.tipoDocumento, m?.numeroDocumento) }
}

export default function CitasPage() {
  const [params, setParams] = useSearchParams()
  const vista = ({ calendario: 'Calendario', atenciones: 'Atenciones' })[params.get('vista')] || 'Listado'
  function setVista(nombre, idCita) {
    const destino = new URLSearchParams()
    if (nombre !== 'Listado') destino.set('vista', nombre.toLowerCase())
    if (idCita != null) destino.set('idCita', idCita)
    setParams(destino)
  }
  const [datos, setDatos] = useState(null)
  const [error, setError] = useState('')
  const [aviso, setAviso] = useState('')
  const [revision, setRevision] = useState(0)
  const [filtros, setFiltros] = useState({ Listado: vacios, Calendario: vacios })
  const [pagina, setPagina] = useState(1)
  const [tamano, setTamano] = useState(10)
  const [detalle, setDetalle] = useState(null)
  const [consultando, setConsultando] = useState(false)
  const consulta = useRef(null)
  useEffect(() => {
    const ac = new AbortController()
    Promise.all([listarCitas(ac.signal), obtenerPacientes(), listarMedicos(ac.signal), listarEspecialidades(ac.signal)])
      .then(([citas, pacientes, medicos, especialidades]) => {
        if (!pacientes?.success || ![citas, pacientes.data, medicos, especialidades].every(Array.isArray)) throw new Error('No se pudo leer el listado de citas.')
        if (!ac.signal.aborted) setDatos({ citas, pacientes: indice(pacientes.data, 'idPaciente'),
          medicos: indice(medicos, 'idMedico'), especialidades: indice(especialidades, 'idEspecialidad') })
      }).catch(e => { if (!ac.signal.aborted) setError(e.message) })
    return () => ac.abort()
  }, [revision])
  useEffect(() => () => consulta.current?.abort(), [])
  function cargar() { setDatos(null); setError(''); setRevision(n => n + 1) }
  async function abrir(id) {
    consulta.current?.abort()
    const ac = new AbortController()
    consulta.current = ac
    setConsultando(true)
    setError('')
    try {
      const c = await obtenerCita(id, ac.signal)
      if (!ac.signal.aborted) setDetalle(completar(c, datos))
    } catch (e) { if (!ac.signal.aborted) setError(e.message) }
    finally { if (!ac.signal.aborted) setConsultando(false) }
  }
  function guardada(actualizada) {
    setAviso('Cita #' + detalle.idCita + ' actualizada correctamente.')
    setDetalle(null)
    setDatos(prev => ({ ...prev, citas: prev.citas.map(c => c.idCita === actualizada.idCita ? actualizada : c) }))
    setRevision(n => n + 1)
  }
  const f = filtros[vista] || vacios
  function filtrar(clave, valor) {
    setFiltros(prev => ({ ...prev, [vista]: { ...prev[vista], [clave]: valor } }))
    if (vista === 'Listado') setPagina(1)
  }
  const texto = limpiar(f.texto)
  const completas = datos ? datos.citas.map(c => completar(c, datos)) : []
  const citas = vista !== 'Atenciones' ? completas.filter(c => {
    const dia = c.fechaHora.slice(0,10)
    return (!f.estado || c.estado === f.estado) && (!f.modalidad || c.tipoCita === f.modalidad)
      && (!f.medico || String(c.idMedico) === f.medico) && (!f.especialidad || String(c.idEspecialidad) === f.especialidad)
      && (!f.desde || dia >= f.desde) && (!f.hasta || dia <= f.hasta)
      && (!texto || [c.paciente, c.medico, c.docPaciente, c.docMedico, '#' + c.idCita].some(v => limpiar(v).includes(texto)))
  }).sort((a,b) => b.idCita - a.idCita) : []
  const actual = Math.min(pagina, Math.max(1, Math.ceil(citas.length / tamano)))
  const lista = vista === 'Listado'
  const selector = (etiqueta, clave, opciones) => <label className="field">{etiqueta}
    <select value={f[clave]} onChange={e => filtrar(clave, e.target.value)}>
      <option value="">Todos</option>{opciones.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
  const espFiltro = new Map(datos?.especialidades)
  for (const m of datos?.medicos.values() || []) {
    if (!espFiltro.has(m.idEspecialidad)) espFiltro.set(m.idEspecialidad, { nombre: 'Especialidad #' + m.idEspecialidad })
  }
  const controles = datos && <div className="citas-filtros">
    {lista ? <label className="field citas-busqueda">Buscar<input type="search" placeholder="ID, nombre o documento" value={f.texto} onChange={e => filtrar('texto', e.target.value)} /></label>
      : selector('Médico', 'medico', [...datos.medicos.values()].map(m => [m.idMedico, nombreCompleto(m)]))}
    {selector('Especialidad', 'especialidad', [...espFiltro].map(([id,e]) => [id,e.nombre]))}
    {selector('Estado', 'estado', estados.map(s => [s,s]))}
    {selector('Modalidad', 'modalidad', modalidades.map(s => [s,s]))}
    {lista && <><label className="field">Desde<input type="date" value={f.desde} max={f.hasta || undefined} onChange={e => filtrar('desde', e.target.value)} /></label>
      <label className="field">Hasta<input type="date" value={f.hasta} min={f.desde || undefined} onChange={e => filtrar('hasta', e.target.value)} /></label></>}
  </div>
  return <section className="citas-page"><header className="page-heading"><div><h1>Citas</h1><p>Gestiona y consulta las citas médicas del sistema.</p></div>
    <Link className="button button--primary" to="/citas/agendar">＋ Agendar cita</Link></header>
    <SelectorVistas etiqueta="Vistas de citas" opciones={['Listado', 'Calendario', 'Atenciones']} activa={vista} seleccionar={setVista} />
    <Notification message={aviso} type="success" onDismiss={() => setAviso('')} />
    <Notification message={error} />
    {!datos ? error ? <button className="button button--secondary" onClick={cargar}>Reintentar</button> : <p role="status">Cargando citas…</p>
      : vista === 'Atenciones' ? <Atenciones citas={completas} medicos={datos.medicos} seleccion={params.get('idCita')} abrir={abrir} />
      : lista ? <section className="citas-panel"><h2>Listado de citas</h2>{controles}
        <div className="patient-table-scroll"><table className="patient-table"><thead><tr>
          {['Cita','Fecha y hora','Paciente','Médico','Especialidad','Tipo de cita','Estado','Acciones'].map(t => <th scope="col" key={t}>{t}</th>)}
        </tr></thead><tbody>{citas.slice((actual-1)*tamano, actual*tamano).map(c => <tr key={c.idCita}>
          <td>#{c.idCita}</td><td>{fechaTexto(c.fechaHora.slice(0,10))} · {c.fechaHora.slice(11,16)}</td><td>{c.paciente}</td>
          <td>{c.medico}</td><td>{c.especialidad}</td><td>{c.tipoCita}</td><td><span className="citas-badge" data-estado={c.estado}>{c.estado}</span></td>
          <td><button className="icon-button action-view" disabled={consultando} aria-label={'Ver detalles de la cita #' + c.idCita} title="Ver detalles" onClick={() => abrir(c.idCita)}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>
          </button></td></tr>)}</tbody></table></div>
        {!citas.length && <p className="table-message" role="status">{f.desde && f.hasta && f.desde > f.hasta ? 'La fecha final debe ser igual o posterior a la inicial.' : 'Sin citas para mostrar.'}</p>}
        <Pagination plural="citas" page={actual} total={citas.length} pageSize={tamano} onPageChange={setPagina} onPageSizeChange={n => { setTamano(n); setPagina(1) }} />
      </section> : <CalendarioCitas citas={citas} filtros={controles} abrir={abrir} />}
    {consultando && <p role="status">Consultando detalles…</p>}
    {detalle && <DetalleCita key={detalle.idCita} cita={detalle} especialidades={[...datos.especialidades.values()]}
      irAtenciones={vista === 'Atenciones' ? null : () => { setDetalle(null); setVista('Atenciones', detalle.idCita) }}
      cerrar={() => setDetalle(null)} guardada={guardada} recargar={() => { setDetalle(null); abrir(detalle.idCita) }} />}
  </section>
}
