export async function obtenerPacientes() {
  const response = await fetch('/api/pacientes')

  if (!response.ok) {
    throw new Error('Error al consultar los pacientes')
  }

  const result = await response.json()

  return result
}

export async function registrarPaciente(paciente) {
  const response = await fetch('/api/pacientes', {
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
  const response = await fetch(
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