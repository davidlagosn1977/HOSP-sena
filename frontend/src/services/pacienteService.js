import peticionApi from './peticionApi.js'

export async function obtenerPacientes() {
  const response = await peticionApi('/api/pacientes')

  if (!response.ok) {
    throw new Error('Error al consultar los pacientes')
  }

  const result = await response.json()

  return result
}

export async function registrarPaciente(paciente) {
  const response = await peticionApi('/api/pacientes', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(paciente),
  })

  const result = await response.json()

 if (!response.ok || result.success === false) {
   throw new Error(result.message || 'Error al registrar el paciente')
  }

  return result
}

export async function verificarPaciente(tipoDocumento, documento) {
  const response = await peticionApi(
    `/api/pacientes/verificar?tipoDocumento=${tipoDocumento}&documento=${documento}`
  )

  const result = await response.json()

  if (!response.ok) {
    throw new Error(
      result.message || 'Error al verificar el paciente'
    )
  }

  return result
}

export async function obtenerPacientePorId(id) {
  const response = await peticionApi(`/api/pacientes/${id}`)

  const result = await response.json()

  if (!response.ok || result.success === false) {
    throw new Error(
      result.message || 'Error al consultar el paciente'
    )
  }

  return result
}

export async function actualizarPaciente(id, paciente) {
  const response = await peticionApi(`/api/pacientes/${id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(paciente),
  })

  const result = await response.json()

  if (!response.ok || result.success === false) {
    throw new Error(
      result.message || 'Error al actualizar el paciente'
    )
  }

  return result
}


export async function desactivarPaciente(id) {
  const response = await peticionApi(`/api/pacientes/${id}`, {
    method: 'DELETE',
  })

  const result = await response.json()

  if (!response.ok || result.success === false) {
    throw new Error(
      result.message || 'Error al desactivar el paciente'
    )
  }

  return result
}
