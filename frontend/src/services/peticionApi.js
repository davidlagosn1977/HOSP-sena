export const eventosSesion = new EventTarget()

export default async function peticionApi(ruta, opciones = {}) {
  const metodo = (opciones.method ?? 'GET').toUpperCase()
  if (!['GET', 'HEAD', 'OPTIONS'].includes(metodo)) {
    const respuesta = await fetch('/api/auth/csrf', { cache: 'no-store', signal: opciones.signal })
    const token = (await respuesta.json().catch(() => null))?.data
    if (!respuesta.ok || !token?.encabezado || !token?.token) {
      throw new Error('No se pudo obtener el token de seguridad.')
    }
    const headers = new Headers(opciones.headers)
    headers.set(token.encabezado, token.token)
    opciones = { ...opciones, headers }
  }

  const respuesta = await fetch(ruta, opciones)
  // Time Injection también usa 401 para indicar que su clave no coincide.
  if (respuesta.status === 401 && !ruta.startsWith('/api/auth/') && ruta !== '/api/dev/reloj') {
    eventosSesion.dispatchEvent(new Event('sesion-vencida'))
  }
  return respuesta
}
