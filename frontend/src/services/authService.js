import solicitar from './solicitar.js'

const ruta = '/api/auth'

export const consultarSesion = signal => solicitar(ruta + '/sesion', { signal })
export const consultarConfiguracion = signal => solicitar(ruta + '/configuracion', { signal })

export function iniciarSesion(usuario, contrasena) {
  return solicitar(ruta + '/login', {
    method: 'POST',
    body: new URLSearchParams({ usuario, contrasena }),
  })
}

export const cerrarSesion = () => solicitar(ruta + '/logout', { method: 'POST' })

export function crearCuenta(datos) {
  return solicitar(ruta + '/configuracion', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(datos),
  }, 'No se pudo crear la cuenta de Gerente.', 201)
}
