import solicitar from './solicitar.js'

export function consultarReporte({ desde, hasta, idMedico }, signal) {
  const parametros = new URLSearchParams()
  if (desde) parametros.set('desde', desde)
  if (hasta) parametros.set('hasta', hasta)
  if (idMedico) parametros.set('idMedico', idMedico)
  const consulta = parametros.size ? '?' + parametros : ''
  return solicitar('/api/reportes' + consulta, { signal }, 'No se pudo consultar el reporte.')
}
