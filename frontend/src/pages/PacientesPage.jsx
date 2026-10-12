import { useEffect, useState } from 'react'
import {
  obtenerPacientes,
  obtenerPacientePorId,
  actualizarPaciente,
  desactivarPaciente,
} from '../services/pacienteService.js'
import PatientTable from '../components/common/PatientTable.jsx'
import PatientForm from '../components/common/PatientForm.jsx'

function PacientesPage() {
  const [pacientes, setPacientes] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [mostrarFormulario, setMostrarFormulario] = useState(false)
  const [pacienteDetalle, setPacienteDetalle] = useState(null)
  const [pacienteEditando, setPacienteEditando] = useState(null)
  const [busqueda, setBusqueda] = useState('')
  const [filtroEstado, setFiltroEstado] = useState('Todos')
  const cargarPacientes = () => {
  obtenerPacientes()
    .then((respuesta) => {
      setPacientes(respuesta.data)
      setError('')
    })
    .catch((error) => {
      setError(error.message)
    })
    .finally(() => {
      setLoading(false)
    })
}
const verPaciente = async (idPaciente) => {
  try {
    const respuesta = await obtenerPacientePorId(idPaciente)
    setPacienteDetalle(respuesta.data)
  } catch (error) {
    console.error(error)
  }
}

const editarPaciente = async (idPaciente) => {
  try {
    const respuesta = await obtenerPacientePorId(idPaciente)
    setPacienteEditando(respuesta.data)
  } catch (error) {
    console.error(error)
  }
}

const handleEditarChange = (event) => {
  const { name, value } = event.target

  setPacienteEditando({
    ...pacienteEditando,
    [name]: value,
  })
}

const guardarCambiosPaciente = async () => {
  try {
    await actualizarPaciente(
      pacienteEditando.idPaciente,
      pacienteEditando
    )

    cargarPacientes()
    setPacienteEditando(null)
  } catch (error) {
    console.error(error)
  }
}

const desactivarPacienteSeleccionado = async (idPaciente) => {
  try {
    await desactivarPaciente(idPaciente)
    cargarPacientes()
  } catch (error) {
    console.error(error)
  }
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
          onVerPaciente={verPaciente}
        />
      )}

      {pacienteDetalle && (
        <div>
          <h3>Detalle del paciente</h3>

          <p>
            Documento: {pacienteDetalle.tipoDocumento}{' '}
            {pacienteDetalle.documento}
          </p>

          <p>
            Nombre: {pacienteDetalle.nombres}{' '}
            {pacienteDetalle.apellidos}
          </p>

          <p>Fecha de nacimiento: {pacienteDetalle.fechaNacimiento}</p>
          <p>Género: {pacienteDetalle.genero}</p>
          <p>Teléfono: {pacienteDetalle.telefono}</p>
          <p>Dirección: {pacienteDetalle.direccion}</p>
          <p>Correo: {pacienteDetalle.email}</p>
          <p>Estado: {pacienteDetalle.estado}</p>
        </div>
      )}

      {pacienteEditando && (
        <div>
          <h3>Editar paciente</h3>

          <select
            name="tipoDocumento"
            value={pacienteEditando.tipoDocumento}
            onChange={handleEditarChange}
          >
            <option value="CC">CC - Cédula de ciudadanía</option>
            <option value="TI">TI - Tarjeta de identidad</option>
            <option value="RC">RC - Registro civil</option>
            <option value="CE">CE - Cédula de extranjería</option>
            <option value="PA">PA - Pasaporte</option>
            <option value="PPT">PPT - Permiso por Protección Temporal</option>
          </select>

          <input
            type="text"
            name="documento"
            value={pacienteEditando.documento}
            onChange={handleEditarChange}
          />

          <input
            type="text"
            name="nombres"
            value={pacienteEditando.nombres}
            onChange={handleEditarChange}
          />

          <input
            type="text"
            name="apellidos"
            value={pacienteEditando.apellidos}
            onChange={handleEditarChange}
          />

          <input
            type="date"
            name="fechaNacimiento"
            value={pacienteEditando.fechaNacimiento}
            onChange={handleEditarChange}
          />

          <select
            name="genero"
            value={pacienteEditando.genero}
            onChange={handleEditarChange}
          >
            <option value="Masculino">Masculino</option>
            <option value="Femenino">Femenino</option>
          </select>

          <input
            type="text"
            name="telefono"
            value={pacienteEditando.telefono}
            onChange={handleEditarChange}
          />

          <input
            type="text"
            name="direccion"
            value={pacienteEditando.direccion}
            onChange={handleEditarChange}
          />

          <input
            type="email"
            name="email"
            value={pacienteEditando.email}
            onChange={handleEditarChange}
          />

          <select
            name="estado"
            value={pacienteEditando.estado}
            onChange={handleEditarChange}
          >
            <option value="Activo">Activo</option>
            <option value="Inactivo">Inactivo</option>
          </select>


          <button
          type="button"
          onClick={guardarCambiosPaciente}
        >
          Guardar cambios
        </button>







        </div>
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

        

        
        <PatientTable 
        pacientes={pacientesFiltrados} 
        onVerPaciente={verPaciente}
        onEditarPaciente={editarPaciente}
        onDesactivarPaciente={desactivarPacienteSeleccionado}
        />
      )}
    </section>
  )
}

export default PacientesPage