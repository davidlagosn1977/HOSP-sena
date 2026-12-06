import solicitar from './solicitar.js'

const oyentes = new Set()
let estado = { referencia: null, error: '' }
let recibido = 0
let peticion = 0

export const leerReloj = () => estado
export function suscribirReloj(avisar) {
  oyentes.add(avisar)
  return () => oyentes.delete(avisar)
}

function avisar() {
  for (const recibir of oyentes) recibir()
}

export function instanteAgenda() {
  const ref = estado.referencia
  if (!ref) return NaN
  return ref.instante + (ref.simulado ? 0 : Math.floor(performance.now() - recibido))
}

export async function sincronizarReloj() {
  const turno = ++peticion
  try {
    const ref = await solicitar('/api/reloj', { cache: 'no-store', signal: AbortSignal.timeout(5000) })
    if (!Number.isSafeInteger(ref?.instante) || ref.zona !== 'America/Bogota' ||
        typeof ref.simulado !== 'boolean' || typeof ref.habilitado !== 'boolean' ||
        (ref.simulado && !ref.habilitado) || !Number.isSafeInteger(ref.revision)) {
      throw new Error('Referencia temporal inválida.')
    }
    if (turno !== peticion) return
    recibido = performance.now()
    estado = { referencia: ref, error: '' }
  } catch {
    if (turno !== peticion) return
    estado = { ...estado, error: 'No se pudo verificar la hora del servidor.' }
  }
  avisar()
}

export function seguirReloj() {
  sincronizarReloj()
  let ultimoIntento = performance.now()
  function consultarSiCorresponde() {
    const intervalo = estado.referencia?.habilitado || estado.error ? 10000 : 60000
    if (performance.now() - ultimoIntento >= intervalo) {
      ultimoIntento = performance.now()
      sincronizarReloj()
    }
    avisar()
  }
  const ticks = setInterval(consultarSiCorresponde, 1000)
  window.addEventListener('focus', sincronizarReloj)
  return () => {
    ++peticion
    clearInterval(ticks)
    window.removeEventListener('focus', sincronizarReloj)
  }
}
