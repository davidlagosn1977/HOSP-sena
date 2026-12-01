import { useEffect, useState } from 'react'
import Notification from '../components/common/Notification.jsx'
import { estados, fechaTexto, hoyColombia, nombreCompleto } from '../components/citas/agenda.js'
import { listarMedicos } from '../services/medicoService.js'
import { consultarReporte } from '../services/reporteService.js'
import '../components/common/PatientTable.css'
import './Reportes.css'

const formato = new Intl.NumberFormat('es-CO')

function filtrosIniciales() {
  const hoy = hoyColombia()
  return { desde: hoy.slice(0, 7) + '-01', hasta: hoy, idMedico: '' }
}

function TarjetaTotal({ titulo, tono, total, children }) {
  return <section className="reportes-panel reportes-total" data-tono={tono}>
    <h3>{titulo}</h3>
    <p className="reportes-valor">{total === null ? '—' : formato.format(total)}</p>
    {children}
  </section>
}

function ResumenPersonas({ titulo, tono, conteo }) {
  return <TarjetaTotal titulo={titulo} tono={tono} total={conteo.activos + conteo.inactivos}>
    <dl className="reportes-conteos">
      <div><dt>Activos</dt><dd>{formato.format(conteo.activos)}</dd></div>
      <div><dt>Inactivos</dt><dd>{formato.format(conteo.inactivos)}</dd></div>
    </dl>
  </TarjetaTotal>
}

function ResumenActual({ datos, general }) {
  return <section className="reportes-resumen" aria-labelledby="reportes-resumen">
    <h2 id="reportes-resumen">Resumen actual</h2>
    <div className="reportes-indicadores">
      <ResumenPersonas titulo="Total de pacientes" tono="azul" conteo={datos.pacientes} />
      <ResumenPersonas titulo="Total de médicos" tono="verde" conteo={datos.medicos} />
      <TarjetaTotal titulo="Total de citas" tono="violeta" total={general?.total ?? null}>
        <p className="reportes-nota muted" role="status">
          {general?.error ? 'Total general no disponible' : general ? 'Histórico de citas' : 'Cargando total general…'}
        </p>
      </TarjetaTotal>
    </div>
    <section className="reportes-panel">
      <h3>Médicos activos por especialidad</h3>
      {datos.medicosPorEspecialidad.length ? <ul className="reportes-especialidades">
        {datos.medicosPorEspecialidad.map(({ idEspecialidad, nombre, activos }) => <li key={idEspecialidad}>
          <span>{nombre}</span><strong>{formato.format(activos)}</strong>
        </li>)}
      </ul> : <p className="muted">No hay médicos activos por especialidad.</p>}
    </section>
  </section>
}

function ResultadoCitas({ citas, filtros, medico }) {
  const conteos = new Map(citas.porEstado.map(({ estado, cantidad }) => [estado, cantidad]))
  const categorias = [...new Set([...estados, ...conteos.keys()])]
  return <>
    <p className="reportes-periodo muted">
      {fechaTexto(filtros.desde)} – {fechaTexto(filtros.hasta)} · {medico}
    </p>
    {citas.total === 0 && <p className="reportes-periodo" role="status">No hay citas para los filtros seleccionados.</p>}
    <div className="patient-table-scroll">
      <table className="patient-table reportes-tabla" aria-label="Conteo de citas por estado">
        <thead><tr><th scope="col">Estado actual</th><th scope="col">Citas</th></tr></thead>
        <tbody>{categorias.map(estado => <tr key={estado}>
          <th scope="row">{estado}</th><td>{formato.format(conteos.get(estado) ?? 0)}</td>
        </tr>)}</tbody>
        <tfoot><tr><th scope="row">Total del período</th><td>{formato.format(citas.total)}</td></tr></tfoot>
      </table>
    </div>
  </>
}

export default function ReportesPage() {
  const [filtros, setFiltros] = useState(filtrosIniciales)
  const [aplicados, setAplicados] = useState(filtros)
  const [resultado, setResultado] = useState(null)
  const [resumen, setResumen] = useState(null)
  const [general, setGeneral] = useState(null)
  const [medicos, setMedicos] = useState(null)
  const [errorMedicos, setErrorMedicos] = useState('')
  const [intentoMedicos, setIntentoMedicos] = useState(0)

  useEffect(() => {
    const solicitud = new AbortController()
    listarMedicos(solicitud.signal).then(filas => {
      if (!Array.isArray(filas)) throw new Error('No se pudo cargar la lista de médicos.')
      if (!solicitud.signal.aborted) {
        setMedicos(filas.toSorted((a, b) => nombreCompleto(a).localeCompare(nombreCompleto(b), 'es')))
      }
    }).catch(() => {
      if (!solicitud.signal.aborted) setErrorMedicos('No se pudo cargar la lista de médicos.')
    })
    return () => solicitud.abort()
  }, [intentoMedicos])

  useEffect(() => {
    const solicitud = new AbortController()
    consultarReporte(aplicados, solicitud.signal).then(datos => {
      if (solicitud.signal.aborted) return
      setResumen(datos)
      setResultado({ filtros: aplicados, citas: datos.citas })
    }).catch(error => {
      if (!solicitud.signal.aborted) setResultado({ filtros: aplicados, error: error.message })
    })
    return () => solicitud.abort()
  }, [aplicados])

  useEffect(() => {
    const solicitud = new AbortController()
    consultarReporte({}, solicitud.signal).then(datos => {
      if (!solicitud.signal.aborted) setGeneral({ total: datos.citas.total })
    }).catch(() => {
      if (!solicitud.signal.aborted) setGeneral({ error: true })
    })
    return () => solicitud.abort()
  }, [])

  function cambiarFiltro({ target: { name, value } }) {
    setFiltros(prev => ({ ...prev, [name]: value }))
  }

  const actual = resultado?.filtros === aplicados ? resultado : null
  const medicoSeleccionado = aplicados.idMedico
    ? nombreCompleto(medicos?.find(m => String(m.idMedico) === aplicados.idMedico))
    : 'Todos los médicos'

  return <div className="reportes-page">
    <header className="page-heading"><h1>Reportes</h1></header>
    {resumen ? <ResumenActual datos={resumen} general={general} /> :
      actual?.error ? null : <p role="status">Cargando resumen…</p>}
    <section className="patients-card" aria-labelledby="reportes-citas">
      <div className="reportes-cabecera">
        <h2 id="reportes-citas">Citas por estado</h2>
        <form className="reportes-filtros" onSubmit={event => {
          event.preventDefault()
          setAplicados({ ...filtros })
        }}>
          <label className="field">Desde<input type="date" name="desde" required
            min="1000-01-01" max={filtros.hasta || '9999-12-31'} value={filtros.desde} onChange={cambiarFiltro} /></label>
          <label className="field">Hasta<input type="date" name="hasta" required
            min={filtros.desde || '1000-01-01'} max="9999-12-31" value={filtros.hasta} onChange={cambiarFiltro} /></label>
          <label className="field">Médico<select name="idMedico" disabled={!medicos}
            value={filtros.idMedico} onChange={cambiarFiltro}>
            <option value="">Todos los médicos</option>
            {medicos?.map(m => <option key={m.idMedico} value={m.idMedico}>
              {nombreCompleto(m)}{m.estado === 'Inactivo' ? ' (inactivo)' : ''}
            </option>)}
          </select></label>
          <button className="button button--primary" type="submit">Consultar</button>
        </form>
        {errorMedicos && <div className="reportes-reintentar">
          <Notification message={errorMedicos} />
          <button className="button button--secondary" onClick={() => {
            setErrorMedicos('')
            setIntentoMedicos(n => n + 1)
          }}>Reintentar médicos</button>
        </div>}
      </div>
      {!actual ? <p className="table-message" role="status">Consultando citas…</p> :
        actual.error ? <div className="reportes-error"><Notification message={actual.error} /></div> :
          <ResultadoCitas citas={actual.citas} filtros={aplicados} medico={medicoSeleccionado} />}
    </section>
  </div>
}
