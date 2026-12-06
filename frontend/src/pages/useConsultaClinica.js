import { useEffect, useState } from 'react'
import { obtenerPacientes } from '../services/pacienteService.js'
import { listarMedicos, listarEspecialidades } from '../services/medicoService.js'
import { listarHistoriasClinicas, obtenerHistoriaClinica, listarVersiones } from '../services/historiaClinicaService.js'

const idValido = id => Number.isSafeInteger(id) && id > 0
// LocalDateTime se recibe como fecha y hora civil colombiana.
function fechaClinica(valor) {
  if (typeof valor !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d(?:\.\d{1,9})?)?$/.test(valor)) return false
  const instante = new Date(valor + 'Z')
  return Number.isFinite(instante.getTime()) && instante.toISOString().slice(0, 16) === valor.slice(0, 16)
}

function versionValida(v) {
  const textoOpcional = valor => valor === null || typeof valor === 'string'
  return idValido(v?.numeroVersion) && idValido(v.idMedicoResponsable) && fechaClinica(v.fechaVersion) &&
    textoOpcional(v.motivoCorreccion) && textoOpcional(v.antecedentes) && textoOpcional(v.observaciones)
}

function leerId(valor) {
  if (valor === null) return null
  const id = Number(valor)
  return /^\d+$/.test(valor) && idValido(id) ? id : NaN
}

async function cargarPacientes() {
  const respuesta = await obtenerPacientes()
  if (!respuesta?.success || !Array.isArray(respuesta.data)) {
    throw new Error(respuesta?.message || 'No se pudieron consultar los pacientes.')
  }
  return respuesta.data
}

async function cargarDirectorio(_, signal) {
  const [medicos, especialidades] = await Promise.all([listarMedicos(signal), listarEspecialidades(signal)])
  return {
    medicos: new Map(medicos.map(m => [m.idMedico, m])),
    especialidades: new Map(especialidades.map(e => [e.idEspecialidad, e.nombre])),
  }
}

async function cargarRegistros(id, signal) {
  const registros = await listarHistoriasClinicas(id, signal)
  if (!Array.isArray(registros) || registros.some(r => r?.idPaciente !== id || !idValido(r.idHistoria) || !fechaClinica(r.fechaCreacion) || !idValido(r.numeroVersionVigente))) {
    throw new Error('No se pudo verificar el listado de este paciente.')
  }
  return [...registros].sort((a, b) => b.fechaCreacion.localeCompare(a.fechaCreacion) || b.idHistoria - a.idHistoria)
}

export async function cargarDetalle(id, signal) {
  const detalle = await obtenerHistoriaClinica(id, signal)
  if (detalle?.idHistoria !== id || !idValido(detalle.idPaciente) || !fechaClinica(detalle.fechaCreacion) ||
      !versionValida(detalle.versionVigente)) {
    throw new Error('No se pudo verificar la versión vigente de esta historia clínica.')
  }
  return detalle
}

async function cargarVersiones(id, signal) {
  const filas = await listarVersiones(id, signal)
  if (!Array.isArray(filas) || !filas.every(versionValida)) {
    throw new Error('La respuesta del historial de versiones no es válida.')
  }
  const ordenadas = [...filas].sort((a, b) => b.numeroVersion - a.numeroVersion)
  if (ordenadas.some((v, i) => v.numeroVersion !== ordenadas.length - i)) {
    throw new Error('El historial recibido tiene versiones faltantes o repetidas.')
  }
  return ordenadas
}

// La clave protege también el primer render después de cambiar la URL,
// antes de que React ejecute la limpieza del efecto anterior.
export function useLectura(clave, consultar) {
  const [respuesta, setRespuesta] = useState(null)
  const [intento, setIntento] = useState(0)
  useEffect(() => {
    if (clave == null) return
    const control = new AbortController()
    consultar(clave, control.signal).then(data => {
      if (!control.signal.aborted) setRespuesta({ clave, intento, data })
    }).catch(error => {
      if (!control.signal.aborted) setRespuesta({ clave, intento, error: error.message, estadoHttp: error.status })
    })
    return () => control.abort()
  }, [clave, consultar, intento])
  const actual = clave != null && respuesta?.clave === clave && respuesta.intento === intento ? respuesta : null
  return { ...actual, cargando: clave != null && !actual, reintentar: () => setIntento(i => i + 1) }
}

export default function useConsultaClinica(params) {
  const idHistoria = leerId(params.get('idHistoria'))
  const solicitado = leerId(params.get('idPaciente'))
  const invalido = Number.isNaN(idHistoria) || Number.isNaN(solicitado)
  const pacientes = useLectura(true, cargarPacientes)
  const historia = useLectura(invalido ? null : idHistoria, cargarDetalle)
  const idPaciente = invalido ? null : solicitado ?? historia.data?.idPaciente
  const paciente = pacientes.data?.find(p => p.idPaciente === idPaciente)
  const registros = useLectura(paciente?.idPaciente, cargarRegistros)
  const directorio = useLectura(true, cargarDirectorio)
  const noCoinciden = historia.data && (historia.data.idPaciente !== idPaciente ||
    (registros.data && !registros.data.some(r => r.idHistoria === idHistoria)))
  let errorContexto = ''
  if (invalido) errorContexto = 'El identificador de la historia clínica o del paciente no es válido.'
  else if (idPaciente && pacientes.data && !paciente) errorContexto = 'No se encontró el paciente asociado.'
  else if (noCoinciden) errorContexto = 'La historia solicitada no corresponde a los registros de este paciente.'
  const detalle = !errorContexto && registros.data && historia.data ? historia.data : null
  const versiones = useLectura(params.get('vista') === 'versiones' ? detalle?.idHistoria : null, cargarVersiones)
  return { pacientes, paciente, historia, registros, directorio, errorContexto, idHistoria, detalle, versiones }
}
