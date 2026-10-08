import './PatientTable.css'

function PatientTable({ pacientes }) {
  return (
    <table className="patient-table">
      <thead>
        <tr>
          <th>Documento</th>
          <th>Nombre</th>
          <th>Teléfono</th>
          <th>Correo</th>
          <th>Estado</th>
        </tr>
      </thead>

      <tbody>
        {pacientes.map((paciente) => (
          <tr key={paciente.idPaciente}>
            <td>
              {paciente.tipoDocumento} {paciente.documento}
            </td>
            <td>
              {paciente.nombres} {paciente.apellidos}
            </td>
            <td>{paciente.telefono}</td>
            <td>{paciente.email}</td>
            <td>
                <span className={`status-badge ${paciente.estado.toLowerCase()}`}>
                    {paciente.estado}
                </span>
                </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export default PatientTable