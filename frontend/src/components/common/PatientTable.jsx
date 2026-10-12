import './PatientTable.css'

function PatientTable({
  pacientes,
  onVerPaciente,
  onEditarPaciente,
  onDesactivarPaciente,
}) {
  return (
    <table className="patient-table">
      <thead>
        <tr>
          <th>Documento</th>
          <th>Nombre</th>
          <th>Teléfono</th>
          <th>Correo</th>
          <th>Estado</th>
          <th>Acciones</th>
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
                <td>
                  <button
                    type="button"
                    onClick={() => onVerPaciente(paciente.idPaciente)}
                  >
                    Ver paciente
                  </button>

                  <button
                    type="button"
                    onClick={() => onEditarPaciente(paciente.idPaciente)}
                  >
                    Editar
                  </button>

                  <button
                    type="button"
                    onClick={() => onDesactivarPaciente(paciente.idPaciente)}
                  >
                    Desactivar
                  </button>

                </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export default PatientTable