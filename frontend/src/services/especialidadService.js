import solicitar from './solicitar.js'

const ruta = '/api/especialidades'

export const consultarCatalogo = signal => solicitar(ruta + '?incluirInactivas=true', { signal })

export function guardarEspecialidad(id, campos) {
  return solicitar(id ? ruta + '/' + id : ruta, {
    method: id ? 'PUT' : 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(campos),
  }, 'No se pudo guardar la especialidad.', id ? 200 : 201)
}
