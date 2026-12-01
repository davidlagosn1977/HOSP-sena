import solicitar from './solicitar.js'

export function consultarReporte({ desde, hasta, idMedico }, signal) {
  const parametros = new URLSearchParams({ desde, hasta })
  if (idMedico) parametros.set('idMedico', idMedico)
  return solicitar('/api/reportes?' + parametros, { signal }, 'No se pudo consultar el reporte.')
}
