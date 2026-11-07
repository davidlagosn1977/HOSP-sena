import Modal from '../common/Modal.jsx'

export default function MedicoDetails({ medico, especialidad, onClose, onEdit, canEdit, closeLabel = 'Cerrar' }) {
  const groups = [
    ['Identificación', [['Tipo de documento', medico.tipoDocumento], ['Número de documento', medico.numeroDocumento],
      ['Nombres', medico.nombres], ['Apellidos', medico.apellidos]]],
    ['Información profesional y contacto', [['Especialidad', especialidad], ['Teléfono', medico.telefono],
      ['Correo electrónico', medico.email], ['Estado', medico.estado]]],
  ]
  return <Modal title="Detalle del médico" description="Información registrada en el sistema." onClose={onClose}
    footer={<><button className="button button--secondary" onClick={onClose}>{closeLabel}</button>
      {onEdit && <button className="button button--primary" disabled={!canEdit} onClick={onEdit}>Editar médico</button>}</>}>
    <div className="patient-fields">{groups.map(([title, fields]) => <section className="field-group detail-group" key={title}>
      <h3>{title}</h3><dl className="patient-details">{fields.map(([label, value]) => <div key={label}>
        <dt>{label}</dt><dd>{label === 'Estado' ? <span className={'status-badge ' + value.toLowerCase()}>{value}</span> : value || 'No registrado'}</dd>
      </div>)}</dl></section>)}</div>
  </Modal>
}
