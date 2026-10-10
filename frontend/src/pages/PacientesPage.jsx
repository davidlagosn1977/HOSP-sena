import { useEffect, useState } from 'react'
import { obtenerPacientes } from '../services/pacienteService.js'
import PatientTable from '../components/common/PatientTable.jsx'
import PatientForm from '../components/common/PatientForm.jsx'

function PacientesPage() {
  const [pacientes, setPacientes] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [mostrarFormulario, setMostrarFormulario] = useState(false)
  const [busqueda, setBusqueda] = useState('')
  const [filtroEstado, setFiltroEstado] = useState('Todos')

  const cargarPacientes = () => {
  obtenerPacientes()
    .then((respuesta) => {
      setPacientes(respuesta.data)
    })
    .catch(() => {
      setError('No fue posible cargar los pacientes')
    })
    .finally(() => {
      setLoading(false)
    })
}  

  useEffect(() => {
    cargarPacientes()
  }, [])

  const pacientesFiltrados = pacientes.filter((paciente) => {
    const textoBusqueda = busqueda.toLowerCase()

    const coincideBusqueda =
      paciente.nombres.toLowerCase().includes(textoBusqueda) ||
      paciente.apellidos.toLowerCase().includes(textoBusqueda) ||
      paciente.documento.includes(textoBusqueda)

    const coincideEstado =
      filtroEstado === 'Todos' || paciente.estado === filtroEstado

    return coincideBusqueda && coincideEstado
  })

  if (loading) {
    return <p>Cargando pacientes...</p>
  }

  if (error) {
    return <p>{error}</p>
  }

  return (
    <section>
      <h1>Pacientes</h1>
      <button onClick={() => setMostrarFormulario(true)}>
        Registrar paciente
      </button>

      {mostrarFormulario && (
        <PatientForm
          onPacienteRegistrado={() => {
            cargarPacientes()
            setMostrarFormulario(false)
          }}
          onCancelar={() => setMostrarFormulario(false)}
        />
      )}
      <input
        type="text"
        placeholder="Buscar paciente..."
        value={busqueda}
        onChange={(event) => setBusqueda(event.target.value)}
      />

      <select
        value={filtroEstado}
        onChange={(event) => setFiltroEstado(event.target.value)}
      >
        <option value="Todos">Todos</option>
        <option value="Activo">Activos</option>
        <option value="Inactivo">Inactivos</option>
      </select>

      <p>Total de pacientes: {pacientesFiltrados.length}</p>

      {pacientesFiltrados.length === 0 ? (
        <p>No se encontraron pacientes.</p>
      ) : (
        <PatientTable pacientes={pacientesFiltrados} />
      )}
    </section>
  )
}

export default PacientesPage