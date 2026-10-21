import { useState } from 'react'
import { actualizarPaciente } from '../../services/pacienteService.js'
import Modal from './Modal.jsx'
import PatientFields from './PatientFields.jsx'
import Notification from './Notification.jsx'

export default function PatientEditForm({ patient, onClose, onSaved }) {
  const [draft, setDraft] = useState({ ...patient })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function submit(event) {
    event.preventDefault()
    if (busy) return
    setBusy(true); setError('')
    try {
      await actualizarPaciente(patient.idPaciente, draft)
      onSaved()
    } catch (error) {
      console.error(error); setError(error.message || 'No se pudieron guardar los cambios.'); setBusy(false)
    }
  }
  return <Modal title="Editar paciente" description="Actualiza la información del paciente." onClose={onClose} busy={busy}
    footer={<><button className="button button--secondary" onClick={onClose} disabled={busy}>Cancelar</button>
      <button className="button button--primary" type="submit" form="patient-edit" disabled={busy}>{busy ? 'Guardando…' : 'Guardar cambios'}</button></>}>
    <Notification message={error} />
    <form id="patient-edit" onSubmit={submit}><fieldset className="form-content" disabled={busy}>
      <PatientFields value={draft} onChange={({ target: { name, value } }) => setDraft((previous) => ({ ...previous, [name]: value }))} />
    </fieldset></form>
  </Modal>
}
