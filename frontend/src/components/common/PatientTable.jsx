import './PatientTable.css'

const icons = {
  view: <><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></>,
  edit: <><path d="m15 4 5 5M4 20l5-1L21 7l-5-5L4 14Z"/></>,
  deactivate: <><circle cx="12" cy="12" r="9"/><path d="m6 6 12 12"/></>,
}
export default function PatientTable({ pacientes, onVerPaciente, onEditarPaciente, onDesactivarPaciente, busy }) {
  return <div className="patient-table-scroll" tabIndex={0} role="region" aria-label="Lista de pacientes">
    <table className="patient-table"><thead><tr>{['Documento', 'Nombre', 'Teléfono', 'Correo', 'Estado', 'Acciones'].map((label) => <th scope="col" key={label}>{label}</th>)}</tr></thead>
      <tbody>{pacientes.map((patient) => <tr key={patient.idPaciente}>
        <td>{patient.tipoDocumento} {patient.documento}</td><td className="patient-name">{patient.nombres} {patient.apellidos}</td>
        <td>{patient.telefono || '—'}</td><td>{patient.email || '—'}</td>
        <td><span className={`status-badge ${patient.estado.toLowerCase()}`}>{patient.estado}</span></td>
        <td><div className="table-actions">{[
          ['view', 'Ver detalles', onVerPaciente], ['edit', 'Editar', onEditarPaciente], ['deactivate', 'Desactivar', onDesactivarPaciente],
        ].map(([icon, label, action]) => <button key={icon} type="button" className={`icon-button action-${icon}`}
          title={label} aria-label={`${label}: ${patient.nombres} ${patient.apellidos}`}
          disabled={busy || (icon === 'deactivate' && patient.estado === 'Inactivo')} onClick={() => action(patient.idPaciente)}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icons[icon]}</svg>
        </button>)}</div></td>
      </tr>)}</tbody></table>
  </div>
}
