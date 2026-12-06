import peticionApi from './peticionApi.js'

export default async function solicitar(ruta, opciones = {}, mensajeError = 'No se pudo completar la solicitud.', estadoEsperado) {
  const response = await peticionApi(ruta, opciones).catch(error => {
    if (opciones.signal?.aborted) throw error
    throw new Error('No se pudo conectar con el servidor.', { cause: error })
  })
  const resultado = await response.json().catch(() => null)
  if (!response.ok || resultado?.success !== true) {
    const error = new Error(resultado?.message || mensajeError)
    error.status = response.status
    throw error
  }
  if (estadoEsperado != null && response.status !== estadoEsperado) {
    throw new Error('El servidor no confirmó la operación con el estado HTTP esperado.')
  }
  return resultado.data
}
