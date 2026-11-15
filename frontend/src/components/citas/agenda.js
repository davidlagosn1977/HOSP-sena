export const estados = ['Programada', 'Confirmada', 'Atendida', 'Cancelada', 'No asistió']
export const modalidades = ['Presencial', 'Virtual']
export const hoyColombia = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Bogota' }).format(new Date())
export const nombreCompleto = p => p ? [p.nombres, p.apellidos].filter(Boolean).join(' ') : ''
export const fechaTexto = (dia, opciones = { dateStyle: 'medium' }) =>
  new Intl.DateTimeFormat('es-CO', { ...opciones, timeZone: 'UTC' }).format(new Date(dia + 'T12:00:00Z'))
export const minutosInicio = c => Number(c.fechaHora.slice(11, 13)) * 60 + Number(c.fechaHora.slice(14, 16))
export const hora = minutos => String(Math.floor(minutos / 60)).padStart(2, '0') + ':' + String(minutos % 60).padStart(2, '0')
export const intervalo = c => hora(minutosInicio(c)) + ' – ' + hora(minutosInicio(c) + c.duracionMinutos)

export function sumarDias(dia, cantidad) {
  const fecha = new Date(dia + 'T12:00:00Z')
  fecha.setUTCDate(fecha.getUTCDate() + cantidad)
  return fecha.toISOString().slice(0, 10)
}

export function lunes(dia) {
  const semana = new Date(dia + 'T12:00:00Z').getUTCDay()
  return sumarDias(dia, -((semana + 6) % 7))
}

export function inicioMes(dia, desplazamiento = 0) {
  const fecha = new Date(dia.slice(0, 7) + '-01T12:00:00Z')
  fecha.setUTCMonth(fecha.getUTCMonth() + desplazamiento)
  return fecha.toISOString().slice(0, 10)
}

// Agrupa las citas que se cruzan y asigna columnas para que todas se puedan seleccionar.
export function distribuir(citas) {
  const orden = [...citas].sort((a, b) => minutosInicio(a) - minutosInicio(b) || a.idCita - b.idCita)
  const resultado = []
  let grupo = [], finales = [], finGrupo = 0
  function cerrarGrupo() {
    for (const item of grupo) resultado.push({ ...item, columnas: finales.length })
    grupo = []
    finales = []
  }
  for (const cita of orden) {
    const inicio = minutosInicio(cita)
    if (inicio >= finGrupo) cerrarGrupo()
    let columna = finales.findIndex(fin => fin <= inicio)
    if (columna < 0) columna = finales.length
    finales[columna] = inicio + cita.duracionMinutos
    finGrupo = Math.max(...finales)
    grupo.push({ cita, columna })
  }
  cerrarGrupo()
  return resultado
}
