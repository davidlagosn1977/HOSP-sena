import { useState } from 'react'
import { registrarPaciente } from '../../services/pacienteService.js'

function PatientForm({ onPacienteRegistrado, onCancelar }) {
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

  const handleChange = (event) => {
    const { name, value } = event.target

    setFormData({
      ...formData,
      [name]: value,
    })
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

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

      
    } catch (error) {
      setError(error.message)
      setMensaje('')
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <h2>Registrar paciente</h2>
      {mensaje && (
        <p>{mensaje}</p>
      )}

      {error && (
        <p>{error}</p>
      )}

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
            <option value="PPT">PPT - Permiso por Protección Temporal</option>
        </select>

      <input
        type="text"
        name="documento"
        placeholder="Documento"
        value={formData.documento}
        onChange={handleChange}
      />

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
    </form>
  )
}

export default PatientForm