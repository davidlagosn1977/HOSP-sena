import '../common/PatientTable.css'

const acciones = [
  ['detalle', 'Ver detalles', 'view', <><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></>],
  ['editar', 'Editar', 'edit', <><path d="m15 4 5 5M4 20l5-1L21 7l-5-5L4 14Z"/></>],
  ['desactivar', 'Desactivar', 'deactivate', <><circle cx="12" cy="12" r="9"/><path d="m6 6 12 12"/></>],
]
export default function MedicoTable({ medicos, especialidad, busy, canEdit, onAction }) {
  return <div className="patient-table-scroll" role="region" aria-label="Lista de médicos" tabIndex={0}>
    <table className="patient-table"><thead><tr>
      {['Documento', 'Nombre completo', 'Especialidad', 'Teléfono', 'Estado', 'Acciones'].map(label => <th scope="col" key={label}>{label}</th>)}
    </tr></thead><tbody>{medicos.map(m => <tr key={m.idMedico}>
      <td>{m.tipoDocumento} {m.numeroDocumento}</td><td className="patient-name">{m.nombres} {m.apellidos}</td>
      <td>{especialidad(m)}</td><td>{m.telefono || 'No registrado'}</td>
      <td><span className={'status-badge ' + m.estado.toLowerCase()}>{m.estado}</span></td>
      <td><div className="table-actions">{acciones.map(([type, label, style, icon]) => <button key={type}
        type="button" className={'icon-button action-' + style} title={label} aria-label={label + ': ' + m.nombres + ' ' + m.apellidos}
        disabled={busy || (type === 'editar' && !canEdit) || (type === 'desactivar' && m.estado === 'Inactivo')} onClick={() => onAction(type, m)}>
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">{icon}</svg>
      </button>)}</div></td>
    </tr>)}</tbody></table>
  </div>
}
