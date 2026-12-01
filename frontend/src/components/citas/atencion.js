import { instanteAgenda } from '../../services/relojAgenda.js'

const diaCompleto = 24 * 60 * 60 * 1000
const relojBogota = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'America/Bogota', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
})

// La API entrega fechaHora como fecha civil colombiana, sin sufijo de zona.
// Representamos ambos relojes civiles en la misma escala para compararlos.
export function horaBogota(instante = instanteAgenda()) {
  const p = Object.fromEntries(relojBogota.formatToParts(instante).map(({ type, value }) => [type, value]))
  return Date.UTC(+p.year, p.month - 1, +p.day, +p.hour, +p.minute, +p.second, instante % 1000)
}

export const inicioCita = cita => Date.parse(cita.fechaHora + 'Z')
export const pendiente = cita => cita.estado === 'Programada' || cita.estado === 'Confirmada'
export const diaDelReloj = ahora => new Date(ahora).toISOString().slice(0, 10)

export const hoyAgenda = () => diaDelReloj(horaBogota())

export function impedimentoTemporal(cita, ahora) {
  const inicio = inicioCita(cita)
  if (!pendiente(cita)) return 'El estado de la cita no permite registrar atención.'
  if (!Number.isFinite(inicio)) return 'No se pudo verificar la hora de inicio.'
  if (ahora < inicio) return 'Disponible desde las ' + cita.fechaHora.slice(11, 16)
  if (ahora > inicio + diaCompleto) return 'El plazo de 24 horas venció.'
  return ''
}

export function impedimento(cita, ahora, historias) {
  const motivo = impedimentoTemporal(cita, ahora)
  if (motivo) return motivo
  if (!historias) return 'Pendiente de verificar la historia clínica.'
  if (historias.has(cita.idCita)) return 'Esta cita ya tiene una atención registrada.'
  return ''
}

export function indicadorTemporal(cita, ahora) {
  const diferencia = ahora - inicioCita(cita)
  if (Math.abs(diferencia) < 60000) return diferencia < 0 ? 'Inicia en menos de un minuto' : 'Acaba de iniciar'
  const minutos = Math.floor(Math.abs(diferencia) / 60000)
  const duracion = minutos >= 60 ? Math.floor(minutos / 60) + ' h ' + minutos % 60 + ' min' : minutos + ' min'
  return diferencia < 0 ? 'Inicia en ' + duracion : 'Inició hace ' + duracion
}
