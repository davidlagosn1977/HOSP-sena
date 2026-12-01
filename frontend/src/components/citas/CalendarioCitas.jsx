import { useState } from 'react'
import { hoyAgenda } from './atencion.js'
import { usePeriodoAgenda } from './useAtenciones.js'
import { distribuir, estados, fechaTexto, hora, inicioMes, intervalo, lunes, minutosInicio, sumarDias } from './agenda.js'

const horas = Array.from({ length: 18 }, (_, i) => i + 5)
const diasSemana = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']

export default function CalendarioCitas({ citas, abrir, filtros }) {
  const [vista, setVista] = useState('Semana')
  const periodo = usePeriodoAgenda()
  const [seleccion, seleccionar] = useState(null)
  const fecha = seleccion?.periodo === periodo ? seleccion.fecha : hoyAgenda()
  const setFecha = fecha => seleccionar({ periodo, fecha })
  const mes = vista === 'Mes'
  const inicio = mes ? lunes(inicioMes(fecha)) : vista === 'Semana' ? lunes(fecha) : fecha
  const dias = []
  const fin = mes ? sumarDias(lunes(sumarDias(inicioMes(fecha, 1), -1)), 6) : sumarDias(inicio, vista === 'Semana' ? 6 : 0)
  for (let dia = inicio; dia <= fin; dia = sumarDias(dia, 1)) dias.push(dia)
  const porDia = new Map(dias.map(dia => [dia, []]))
  for (const cita of citas) porDia.get(cita.fechaHora.slice(0, 10))?.push(cita)
  const cantidad = [...porDia.values()].reduce((total, lista) => total + lista.length, 0)
  function avanzar(sentido) {
    setFecha(mes ? inicioMes(fecha, sentido) : sumarDias(fecha, sentido * dias.length))
  }
  function evento(cita, estilo) {
    const texto = intervalo(cita) + ' · ' + cita.paciente + ' · ' + cita.medico + ' · ' + cita.estado + ' · ' + cita.tipoCita
    return <button key={cita.idCita} className="cal-evento" style={estilo} data-estado={cita.estado}
      title={texto} aria-label={'Ver cita #' + cita.idCita + ', ' + texto} onClick={() => abrir(cita.idCita)}>
      <strong>{mes ? cita.fechaHora.slice(11, 16) : intervalo(cita)}</strong> {cita.paciente}
      {!mes && <small>{cita.medico} · {cita.estado} · {cita.tipoCita}</small>}
    </button>
  }
  return <section className="citas-panel"><h2>Calendario de citas</h2>
    <div className="cal-toolbar">
      <div><button className="icon-button" aria-label="Periodo anterior" onClick={() => avanzar(-1)}>‹</button>
        <button className="icon-button" aria-label="Periodo siguiente" onClick={() => avanzar(1)}>›</button>
        <button className="button button--secondary" onClick={() => setFecha(hoyAgenda())}>Hoy</button></div>
      <strong aria-live="polite">{mes ? fechaTexto(fecha, { month: 'long', year: 'numeric' }) : fechaTexto(inicio) + (fin === inicio ? '' : ' – ' + fechaTexto(fin))}</strong>
      <div className="cita-segmentos" aria-label="Vista de calendario" role="group">{['Día', 'Semana', 'Mes'].map(v =>
        <button key={v} aria-pressed={vista === v} onClick={() => setVista(v)}>{v}</button>)}</div>
    </div>
    {filtros}
    <p className="muted" role="status">{cantidad ? cantidad + (cantidad === 1 ? ' cita' : ' citas') : 'Sin citas en este periodo con los filtros seleccionados.'}</p>
    <div className="cal-scroll" tabIndex={0} role="region" aria-label="Agenda del periodo">
      {mes ? <div className="cal-mes">{diasSemana.map(d => <strong key={d}>{d}</strong>)}
        {dias.map(dia => <section key={dia} className="cal-celda" data-externo={dia.slice(0, 7) !== fecha.slice(0, 7)}>
          <button className="cal-numero" aria-label={'Ver día ' + fechaTexto(dia)} onClick={() => { setFecha(dia); setVista('Día') }}>{Number(dia.slice(-2))}</button>
          {[...porDia.get(dia)].sort((a,b) => a.fechaHora.localeCompare(b.fechaHora)).map(c => evento(c))}
        </section>)}</div> : <div className={'cal-tiempo ' + (vista === 'Semana' ? 'cal-semana' : '')} style={{ '--dias': dias.length }}>
        <strong className="cal-cabecera">Hora</strong>{dias.map(d => <strong className="cal-cabecera" data-hoy={d === hoyAgenda()} key={d}>
          {fechaTexto(d, { weekday: 'short', day: 'numeric', month: 'short' })}</strong>)}
        <div className="cal-horas">{horas.map(h => <small key={h} style={{ top: (h - 5) / 17 * 100 + '%' }}>{hora(h * 60)}</small>)}</div>
        {dias.map(dia => <div className="cal-dia" key={dia}>{distribuir(porDia.get(dia)).map(({ cita, columna, columnas }) =>
          evento(cita, { top: (minutosInicio(cita) - 300) / 1020 * 100 + '%', height: cita.duracionMinutos / 1020 * 100 + '%',
            left: columna / columnas * 100 + '%', width: 100 / columnas + '%' }))}</div>)}
      </div>}
    </div>
    <div className="cal-leyenda">{estados.map(e => <span key={e} className="citas-badge" data-estado={e}>{e}</span>)}</div>
  </section>
}
