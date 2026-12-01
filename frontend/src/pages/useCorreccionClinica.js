import { useEffect, useRef, useState } from 'react'
import { useBlocker, useNavigate } from 'react-router-dom'
import { obtenerPacientePorId } from '../services/pacienteService.js'
import { listarMedicos, listarEspecialidades } from '../services/medicoService.js'
import { registrarCorreccion } from '../services/historiaClinicaService.js'
import { cargarDetalle, useLectura } from './useConsultaClinica.js'

async function pacientePorId(id) {
  const respuesta = await obtenerPacientePorId(id)
  if (respuesta?.data?.idPaciente !== id) throw new Error('No se pudo identificar al paciente de esta historia.')
  return respuesta.data
}
const medicosDisponibles = async (_, signal) => {
  const lista = await listarMedicos(signal)
  if (!Array.isArray(lista)) throw new Error('No se pudo recuperar el directorio médico.')
  return lista
}
const especialidadesDisponibles = (_, signal) => listarEspecialidades(signal)

export function useContextoCorreccion(id) {
  const historia = useLectura(id, cargarDetalle)
  const paciente = useLectura(historia.data?.idPaciente, pacientePorId)
  const medicos = useLectura(id, medicosDisponibles)
  const especialidades = useLectura(id, especialidadesDisponibles)
  return { historia, paciente, medicos, especialidades }
}

const utf8 = new TextEncoder()
function validar(form, medicos) {
  if (!medicos.some(m => m.idMedico === Number(form.idMedicoResponsable) && m.idMedico > 0)) return 'Selecciona un médico del directorio.'
  if (!form.motivoCorreccion.trim()) return 'Escribe el motivo de la corrección.'
  if (!form.antecedentes.trim() && !form.observaciones.trim()) return 'Completa antecedentes u observaciones.'
  for (const [campo, etiqueta] of [['motivoCorreccion', 'Motivo de corrección'], ['antecedentes', 'Antecedentes'], ['observaciones', 'Observaciones']]) {
    if (utf8.encode(form[campo]).length > 65535) return etiqueta + ' supera el límite de 65.535 bytes UTF-8.'
  }
  return ''
}

export function useBorradorCorreccion(historia, medicos, volver) {
  const base = historia.versionVigente
  const inicial = { idMedicoResponsable: '', motivoCorreccion: '', antecedentes: base.antecedentes ?? '', observaciones: base.observaciones ?? '' }
  const [form, setForm] = useState(inicial)
  const [confirmando, confirmar] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')
  const [baseCambio, setBaseCambio] = useState(false)
  const bloqueo = useRef(false)
  const exito = useRef(false)
  const activo = useRef(false)
  const navegar = useNavigate()
  const cambios = Object.keys(inicial).some(k => inicial[k] !== form[k])
  const salida = useBlocker(() => !exito.current && (cambios || bloqueo.current))
  const invalido = validar(form, medicos)

  useEffect(() => { activo.current = true; return () => { activo.current = false } }, [])
  useEffect(() => {
    if (!cambios) return
    const advertir = evento => { if (!exito.current) { evento.preventDefault(); evento.returnValue = '' } }
    window.addEventListener('beforeunload', advertir)
    return () => window.removeEventListener('beforeunload', advertir)
  }, [cambios])

  function editar(campo, valor) {
    setForm(prev => ({ ...prev, [campo]: valor }))
    setError('')
  }
  function solicitar(evento) {
    evento.preventDefault()
    if (!bloqueo.current && !baseCambio && !invalido) confirmar(true)
  }
  async function guardar() {
    if (!confirmando || bloqueo.current || baseCambio || invalido) return
    bloqueo.current = true
    setEnviando(true)
    setError('')
    try {
      const actual = await cargarDetalle(historia.idHistoria)
      if (!activo.current) return
      if (actual.versionVigente.numeroVersion !== base.numeroVersion || actual.idPaciente !== historia.idPaciente) {
        setBaseCambio(true)
        throw new Error('La versión vigente cambió. Conservamos tu borrador aquí. Vuelve al historial para revisar la nueva versión antes de preparar otra corrección.')
      }
      const creada = await registrarCorreccion(historia.idHistoria, {
        idMedicoResponsable: Number(form.idMedicoResponsable), motivoCorreccion: form.motivoCorreccion,
        antecedentes: form.antecedentes.trim() ? form.antecedentes : null,
        observaciones: form.observaciones.trim() ? form.observaciones : null,
      })
      if (creada.numeroVersion <= base.numeroVersion) throw new Error('El servidor no confirmó un número de versión nuevo.')
      if (!activo.current) return
      exito.current = true
      navegar(volver + '&version=' + creada.numeroVersion, { replace: true, state: { avisoCorreccionHasta: Date.now() + 6500 } })
    } catch (e) {
      if (!activo.current) return
      setError(e.message || 'No se pudo registrar la corrección.')
      confirmar(false)
      setEnviando(false)
      bloqueo.current = false
    }
  }
  return { form, editar, invalido, error, confirmando, confirmar, enviando, solicitar, guardar, salida, baseCambio }
}
