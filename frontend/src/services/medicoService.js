import peticionApi from './peticionApi.js'

async function request(path, { method = 'GET', body, signal } = {}) {
  let response
  try {
    response = await peticionApi(path, {
      method, signal,
      ...(body && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
    })
  } catch (error) {
    if (signal?.aborted) throw error
    throw new Error('No se pudo conectar con el servidor. Intenta de nuevo.', { cause: error })
  }
  const result = await response.json().catch(() => null)
  if (!response.ok || result?.success !== true) {
    const fallback = response.status === 409 ? 'Ya existe un médico con ese tipo y número de documento.' : 'No se pudo completar la solicitud.'
    throw new Error(result?.message || fallback)
  }
  return result.data
}

const url = '/api/medicos'
export const listarMedicos = signal => request(url, { signal })
export async function verificarMedico(tipo, numero, signal) {
  const medicos = await listarMedicos(signal)
  if (!Array.isArray(medicos) || medicos.some(m => !m || typeof m.tipoDocumento !== 'string' || typeof m.numeroDocumento !== 'string')) {
    throw new Error('No se pudo verificar el documento: respuesta de médicos no válida.')
  }
  const normalize = value => value.trim().toUpperCase()
  return medicos.find(m => normalize(m.tipoDocumento) === normalize(tipo) &&
    normalize(m.numeroDocumento) === normalize(numero)) ?? null
}
export const obtenerMedico = (id, signal) => request(url + '/' + id, { signal })
export const registrarMedico = body => request(url, { method: 'POST', body })
export const actualizarMedico = (id, body) => request(url + '/' + id, { method: 'PUT', body })
export const desactivarMedico = id => request(url + '/' + id, { method: 'DELETE' })
export const listarEspecialidades = signal => request('/api/especialidades', { signal })
