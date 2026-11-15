async function solicitar(ruta, opciones) {
  const response = await fetch(ruta, opciones).catch(error => {
    if (opciones.signal?.aborted) throw error
    throw new Error('No se pudo conectar con el servidor.', { cause: error })
  })
  const resultado = await response.json().catch(() => null)
  if (!response.ok || resultado?.success !== true) {
    const error = new Error(resultado?.message || 'No se pudo completar la solicitud de citas.')
    error.status = response.status
    throw error
  }
  return resultado.data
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
