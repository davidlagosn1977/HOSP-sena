import { useEffect, useState, useSyncExternalStore } from 'react'
import { listarHistoriasClinicas } from '../../services/historiaClinicaService.js'
import { leerReloj, suscribirReloj } from '../../services/relojAgenda.js'
import { horaBogota, hoyAgenda } from './atencion.js'

export function useHoraBogota() {
  const [ahora, actualizar] = useState(horaBogota)
  useEffect(() => {
    const tick = () => actualizar(horaBogota())
    return suscribirReloj(tick)
  }, [])
  return ahora
}

function periodoAgenda() {
  const ref = leerReloj().referencia
  return [hoyAgenda(), ref.revision, ref.simulado ? ref.instante : 'real'].join('/')
}

// Invalida horarios calculados con otra referencia, incluso si se simula el mismo día.
export function usePeriodoAgenda() {
  return useSyncExternalStore(suscribirReloj, periodoAgenda)
}

export function useHistoriasDeCitas(idPaciente) {
  const [resultado, setResultado] = useState({})
  const [intento, setIntento] = useState(0)
  useEffect(() => {
    const ac = new AbortController()
    listarHistoriasClinicas(idPaciente, ac.signal).then(filas => {
      if (!Array.isArray(filas) || filas.some(h => !Number.isInteger(h?.idCita))) {
        throw new Error('No se pudo verificar qué citas tienen historia clínica.')
      }
      if (!ac.signal.aborted) setResultado({ ids: new Set(filas.map(h => h.idCita)) })
    }).catch(e => { if (!ac.signal.aborted) setResultado({ error: e.message }) })
    return () => ac.abort()
  }, [idPaciente, intento])
  return { ...resultado, reintentar() { setResultado({}); setIntento(n => n + 1) } }
}
