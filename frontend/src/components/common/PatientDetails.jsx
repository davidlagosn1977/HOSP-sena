import Modal from './Modal.jsx'
import Notification from './Notification.jsx'

const groups = [
  { title: 'Identificación', fields: [['tipoDocumento', 'Tipo de documento'], ['documento', 'Número de documento'],
    ['nombres', 'Nombres'], ['apellidos', 'Apellidos'], ['fechaNacimiento', 'Fecha de nacimiento']] },
  { title: 'Contacto y datos generales', fields: [['genero', 'Género'], ['telefono', 'Teléfono'],
    ['direccion', 'Dirección'], ['email', 'Correo electrónico'], ['estado', 'Estado']] },
]

export default function PatientDetails({ patient, onClose, onEdit, busy, error, returnToForm }) {
  return <Modal title="Detalle del paciente" description="Información registrada en el sistema." onClose={onClose} busy={busy}
    footer={<><button className="button button--secondary" onClick={onClose} disabled={busy}>{returnToForm ? 'Volver al registro' : 'Cerrar'}</button>
      <button className="button button--primary" onClick={onEdit} disabled={busy}>Editar paciente</button></>}>
    <Notification message={error} />
    <div className="patient-fields">{groups.map((group) => <section className="field-group detail-group" key={group.title} aria-label={group.title}>
      <h3>{group.title}</h3><dl className="patient-details">{group.fields.map(([key, label]) => <div key={key}><dt>{label}</dt><dd>
      {key === 'estado' ? <span className={`status-badge ${patient.estado?.toLowerCase()}`}>{patient.estado}</span> : patient[key] || 'No registrado'}
    </dd></div>)}</dl></section>)}</div>
  </Modal>
}
