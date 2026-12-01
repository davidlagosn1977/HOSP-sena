import solicitar from './solicitar.js'

const ruta = '/api/historias-clinicas'

export function listarHistoriasClinicas(idPaciente, signal) {
  const consulta = idPaciente == null ? '' : '?' + new URLSearchParams({ idPaciente })
  return solicitar(ruta + consulta, { signal })
}

export function obtenerHistoriaClinica(idHistoria, signal) {
  return solicitar(ruta + '/' + idHistoria, { signal })
}

export function listarVersiones(idHistoria, signal) {
  return solicitar(ruta + '/' + idHistoria + '/versiones', { signal })
}

function enviar(destino, datos, estadoEsperado) {
  return solicitar(destino, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(datos),
  }, undefined, estadoEsperado)
}

export async function registrarAtencion(datos) {
  const registro = await enviar(ruta, datos, 201)
  if (!Number.isInteger(registro?.idHistoria) || registro.idHistoria <= 0 ||
      registro.idCita !== datos.idCita || registro.estadoCita !== 'Atendida') {
    throw new Error('No se pudo verificar la historia creada en la respuesta del servidor.')
  }
  return registro
}

export async function registrarCorreccion(idHistoria, datos) {
  const creada = await enviar(ruta + '/' + idHistoria + '/versiones', datos, 201)
  if (creada?.idHistoria !== idHistoria || !Number.isSafeInteger(creada.idVersion) || creada.idVersion <= 0 ||
      !Number.isSafeInteger(creada.numeroVersion) || creada.numeroVersion < 2) {
    throw new Error('No se pudo verificar la nueva versión en la respuesta del servidor.')
  }
  return creada
}
