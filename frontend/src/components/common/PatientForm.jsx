import { useState } from 'react'
import {
  registrarPaciente,
  verificarPaciente,
} 

from '../../services/pacienteService.js'
function PatientForm({
  onPacienteRegistrado,
  onCancelar,
  onVerPaciente,
}) {
  const [formData, setFormData] = useState({
    tipoDocumento: '',
    documento: '',
    nombres: '',
    apellidos: '',
    fechaNacimiento: '',
    genero: '',
    telefono: '',
    direccion: '',
    email: '',
    estado: 'Activo',
  })

  const [mensaje, setMensaje] = useState('')
  const [error, setError] = useState('')
  const [pacienteEncontrado, setPacienteEncontrado] = useState(null)
  const [mostrarResumen, setMostrarResumen] = useState(false)


  const handleChange = (event) => {
    const { name, value } = event.target

    if (name === 'tipoDocumento' || name === 'documento') {
      setPacienteEncontrado(null)
      setMostrarResumen(false)
  
    }

    setFormData({
      ...formData,
      [name]: value,
    })
  }

  const verificarDocumento = async () => {
    if (!formData.tipoDocumento || !formData.documento) {
      return
    }

    try {
      const respuesta = await verificarPaciente(
        formData.tipoDocumento,
        formData.documento
      )

      setPacienteEncontrado(respuesta.data)
    } catch (error) {
      console.error(error)
    }
  }


const verPaciente = () => {
  if (!pacienteEncontrado) {
    return
  }

  onVerPaciente(pacienteEncontrado.idPaciente)
  setMostrarResumen(false)
}



  const handleSubmit = async (event) => {
    event.preventDefault()

    if (pacienteEncontrado) {
      return
    }

    try {
      const respuesta = await registrarPaciente(formData)

      onPacienteRegistrado()

      setMensaje(respuesta.message)
      setError('')

      setFormData({
        tipoDocumento: '',
        documento: '',
        nombres: '',
        apellidos: '',
        fechaNacimiento: '',
        genero: '',
        telefono: '',
        direccion: '',
        email: '',
        estado: 'Activo',
      })

      setPacienteEncontrado(null)
      setMostrarResumen(false)
    } catch (error) {
      setError(error.message)
      setMensaje('')
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <h2>Registrar paciente</h2>

      {mensaje && <p>{mensaje}</p>}

      {error && <p>{error}</p>}

      <select
        name="tipoDocumento"
        value={formData.tipoDocumento}
        onChange={handleChange}
      >
        <option value="">Seleccione tipo de documento</option>
        <option value="CC">CC - Cédula de ciudadanía</option>
        <option value="TI">TI - Tarjeta de identidad</option>
        <option value="RC">RC - Registro civil</option>
        <option value="CE">CE - Cédula de extranjería</option>
        <option value="PA">PA - Pasaporte</option>
        <option value="PPT">
          PPT - Permiso por Protección Temporal
        </option>
      </select>

      <input
        type="text"
        name="documento"
        placeholder="Documento"
        value={formData.documento}
        onChange={handleChange}
        onBlur={verificarDocumento}
      />

      {/* Aviso de coincidencia */}
      {pacienteEncontrado && !mostrarResumen && (
        <div>
          <p>
            Ya existe un paciente con ese tipo y número de documento.
          </p>

          <button
            type="button"
            onClick={() => setMostrarResumen(true)}
          >
            Ver coincidencia
          </button>
        </div>
      )}

      {/* Resumen del paciente encontrado */}
      {pacienteEncontrado && mostrarResumen && (
        <div>
          <h3>Coincidencia encontrada</h3>

          <p>
            {pacienteEncontrado.tipoDocumento}{' '}
            {pacienteEncontrado.documento}
          </p>

          <p>
            {pacienteEncontrado.nombres}{' '}
            {pacienteEncontrado.apellidos}
          </p>

          <p>Estado: {pacienteEncontrado.estado}</p>
          <p>Teléfono: {pacienteEncontrado.telefono}</p>
          <p>Correo: {pacienteEncontrado.email}</p>

          <button
            type="button"
            onClick={() => setMostrarResumen(false)}
          >
            Volver
         </button>
         <button
            type="button"
            onClick={verPaciente}
          >
            Ver paciente
          </button>
          </div>
      )}
      {/* Formulario normal */}
      {!mostrarResumen && (
        <>
          <input
            type="text"
            name="nombres"
            placeholder="Nombres"
            value={formData.nombres}
            onChange={handleChange}
          />

          <input
            type="text"
            name="apellidos"
            placeholder="Apellidos"
            value={formData.apellidos}
            onChange={handleChange}
          />

          <input
            type="date"
            name="fechaNacimiento"
            value={formData.fechaNacimiento}
            onChange={handleChange}
          />

          <select
            name="genero"
            value={formData.genero}
            onChange={handleChange}
          >
            <option value="">Seleccione género</option>
            <option value="Masculino">Masculino</option>
            <option value="Femenino">Femenino</option>
          </select>

          <input
            type="text"
            name="telefono"
            placeholder="Teléfono"
            value={formData.telefono}
            onChange={handleChange}
          />

          <input
            type="text"
            name="direccion"
            placeholder="Dirección"
            value={formData.direccion}
            onChange={handleChange}
          />

          <input
            type="email"
            name="email"
            placeholder="Correo"
            value={formData.email}
            onChange={handleChange}
          />

          <select
            name="estado"
            value={formData.estado}
            onChange={handleChange}
          >
            <option value="Activo">Activo</option>
            <option value="Inactivo">Inactivo</option>
          </select>

          <button type="button" onClick={onCancelar}>
            Cancelar
          </button>

          <button type="submit">
            Guardar paciente
          </button>
        </>
      )}
    </form>
  )
}

export default PatientForm