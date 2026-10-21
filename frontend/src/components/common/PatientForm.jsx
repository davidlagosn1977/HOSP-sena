import { useRef, useState } from 'react'
import { registrarPaciente, verificarPaciente } from '../../services/pacienteService.js'
import Modal from './Modal.jsx'
import PatientFields from './PatientFields.jsx'
import Notification from './Notification.jsx'

export default function PatientForm({ onPacienteRegistrado, onCancelar, onVerPaciente, hidden = false, consulting = false, consultationError }) {
  const [formData, setFormData] = useState({ tipoDocumento: '', documento: '', nombres: '', apellidos: '', fechaNacimiento: '', genero: '', telefono: '', direccion: '', email: '', estado: 'Activo' })
  const [error, setError] = useState('')
  const [pacienteEncontrado, setPacienteEncontrado] = useState(null)
  const [mostrarResumen, setMostrarResumen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [checking, setChecking] = useState(false)
  const verification = useRef(0)
  const busy = saving || consulting

  function handleChange({ target: { name, value } }) {
    if (name === 'tipoDocumento' || name === 'documento') {
      verification.current += 1
      setPacienteEncontrado(null); setMostrarResumen(false); setChecking(false); setError('')
    }
    setFormData((previous) => ({ ...previous, [name]: value }))
  }

  async function verificarDocumento() {
    if (!formData.tipoDocumento || !formData.documento) return
    const request = ++verification.current
    setChecking(true); setError('')
    try {
      const respuesta = await verificarPaciente(formData.tipoDocumento, formData.documento)
      if (request === verification.current) setPacienteEncontrado(respuesta.data)
    } catch (error) {
      console.error(error)
      if (request === verification.current) setError(error.message || 'No se pudo verificar el documento.')
    } finally {
      if (request === verification.current) setChecking(false)
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (pacienteEncontrado || checking || busy) return
    setSaving(true); setError('')
    try {
      await registrarPaciente(formData)
      onPacienteRegistrado()
    } catch (error) {
      console.error(error); setError(error.message || 'No se pudo registrar el paciente.'); setSaving(false)
    }
  }

  // Preserve the draft while the shared detail modal is displayed, without stacking dialogs.
  if (hidden) return null
  return <Modal title={mostrarResumen ? 'Coincidencia encontrada' : 'Registrar paciente'}
    description={mostrarResumen ? 'Revisa el registro existente antes de continuar.' : 'Completa la información básica del paciente.'}
    onClose={onCancelar} busy={busy} footer={mostrarResumen ? <>
      <button className="button button--secondary" onClick={() => setMostrarResumen(false)} disabled={busy}>Volver</button>
      <button className="button button--primary" onClick={() => onVerPaciente(pacienteEncontrado.idPaciente)} disabled={busy}>{consulting ? 'Consultando…' : 'Ver detalles'}</button>
    </> : <>
      <button className="button button--secondary" onClick={onCancelar} disabled={busy}>Cancelar</button>
      <button className="button button--primary" type="submit" form="patient-register" disabled={busy || checking || !!pacienteEncontrado}>{saving ? 'Guardando…' : 'Guardar paciente'}</button>
    </>}>
    <Notification message={error || consultationError} />
    {mostrarResumen ? <dl className="patient-details">
      <div><dt>Documento</dt><dd>{pacienteEncontrado.tipoDocumento} {pacienteEncontrado.documento}</dd></div>
      <div><dt>Nombre</dt><dd>{pacienteEncontrado.nombres} {pacienteEncontrado.apellidos}</dd></div>
      <div><dt>Estado</dt><dd>{pacienteEncontrado.estado}</dd></div>
      <div><dt>Teléfono</dt><dd>{pacienteEncontrado.telefono || 'No registrado'}</dd></div>
      <div><dt>Correo electrónico</dt><dd>{pacienteEncontrado.email || 'No registrado'}</dd></div>
    </dl> : <form id="patient-register" onSubmit={handleSubmit}><fieldset className="form-content" disabled={busy}>
      <PatientFields value={formData} onChange={handleChange} onDocumentBlur={verificarDocumento}
        documentNotice={<>
          {checking && <p role="status" className="muted">Verificando documento…</p>}
          {pacienteEncontrado && <div className="match-notice" role="status">
            <p>Ya existe un paciente con este tipo y número de documento.</p>
            <button className="text-button" type="button" onClick={() => setMostrarResumen(true)}>Ver coincidencia</button>
          </div>}
        </>} />
    </fieldset></form>}
  </Modal>
}
