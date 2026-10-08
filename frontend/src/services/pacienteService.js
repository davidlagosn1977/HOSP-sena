export async function obtenerPacientes() {
  const response = await fetch('/api/pacientes')

  if (!response.ok) {
    throw new Error('Error al consultar los pacientes')
  }

  const result = await response.json()

  return result
}