import solicitarApi from './solicitar.js'

function solicitar(ruta, opciones) {
  return solicitarApi(ruta, opciones, 'No se pudo completar la solicitud de citas.')
}

export function consultarAgenda(criterios, signal) {
  return solicitar('/api/citas/disponibilidad/agenda?' + new URLSearchParams(criterios), { signal })
}

export function registrarCita(cita) {
  return solicitar('/api/citas', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(cita),
  })
}

export const listarCitas = signal => solicitar('/api/citas', { signal })
export const obtenerCita = (id, signal) => solicitar('/api/citas/' + id, { signal })
export const actualizarCita = (id, cita) => solicitar('/api/citas/' + id, {
  method: 'PUT',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(cita),
})
