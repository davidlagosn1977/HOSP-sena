import { useEffect, useRef, useState } from 'react'
import { fechaTexto, intervalo, nombreCompleto } from './agenda.js'
import { diaDelReloj, impedimento, indicadorTemporal, pendiente } from './atencion.js'
import { BotonRegistro, EstadoConsulta } from './RegistroAtencion.jsx'
import { useHistoriasDeCitas, useHoraBogota } from './useAtenciones.js'

export default function Atenciones({ citas, medicos, seleccion, abrir }) {
  const ahora = useHoraBogota()
  const hoy = diaDelReloj(ahora)
  const consulta = useHistoriasDeCitas()
  const [medico, setMedico] = useState('')
  const tarjeta = useRef(null)
  const delDia = citas.filter(c => pendiente(c) && c.fechaHora.slice(0, 10) === hoy)
    .sort((a, b) => a.fechaHora.localeCompare(b.fechaHora) || a.idCita - b.idCita)
  const visibles = medico ? delDia.filter(c => String(c.idMedico) === medico) : delDia
  const disponibles = visibles.filter(c => !impedimento(c, ahora, consulta.ids)).length
  const encontrada = visibles.some(c => String(c.idCita) === seleccion)
  useEffect(() => {
    if (encontrada) tarjeta.current?.scrollIntoView({ block: 'nearest' })
  }, [encontrada, seleccion])
  return <section className="citas-panel atenciones">
    <header><div><h2>Atenciones de hoy</h2><p>{fechaTexto(hoy, { dateStyle: 'full' })}</p></div>
      <p>El registro está disponible desde el inicio de la cita y hasta 24 horas después.</p></header>
    <div className="atenciones-filtro"><label className="field">Médico<select value={medico} onChange={e => setMedico(e.target.value)}>
      <option value="">Todos los médicos</option>{[...medicos.values()].map(m => <option key={m.idMedico} value={m.idMedico}>{nombreCompleto(m)}</option>)}
    </select></label>
    <p>Pendientes: {visibles.length}{consulta.ids && ' · Disponibles para atender: ' + disponibles}</p></div>
    <EstadoConsulta consulta={consulta} />
    {!visibles.length && <p role="status">{delDia.length ? 'Sin citas pendientes para el médico seleccionado.' : 'No hay citas pendientes para hoy.'}</p>}
    <ul className="atenciones-lista">{visibles.map(c => {
      const elegida = String(c.idCita) === seleccion
      return <li key={c.idCita} ref={elegida ? tarjeta : null} aria-current={elegida || undefined}>
        <div><h3>{c.paciente}</h3><small>Cita #{c.idCita} · {c.docPaciente || 'Sin documento'}</small></div>
        <div>{c.medico}<small>{c.especialidad}</small></div>
        <div><strong>{intervalo(c)}</strong><small>{fechaTexto(hoy)}</small></div>
        <div><span className="citas-badge" data-estado={c.estado}>{c.estado}</span><small>{indicadorTemporal(c, ahora)}</small></div>
        <div className="atencion-acciones"><BotonRegistro cita={c} ahora={ahora} historias={consulta.ids} />
          <button className="atencion-detalles" onClick={() => abrir(c.idCita)}>Ver detalles</button></div>
      </li>
    })}</ul>
  </section>
}
