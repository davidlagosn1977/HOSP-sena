import { useEffect, useId, useRef, useState } from 'react'
import Modal from '../common/Modal.jsx'
import Notification from '../common/Notification.jsx'
import MedicoDetails from './MedicoDetails.jsx'
import { verificarMedico, obtenerMedico } from '../../services/medicoService.js'

const initial = { tipoDocumento: '', numeroDocumento: '', nombres: '', apellidos: '', idEspecialidad: '', telefono: '', email: '', estado: 'Activo' }
const tipos = ['CC', 'TI', 'RC', 'CE', 'PA', 'PPT']

export default function MedicoForm({ medico, especiales, busy, error, onClose, onSave }) {
  const id = useId()
  const [draft, setDraft] = useState(() => Object.fromEntries(Object.keys(initial).map(key => [key, medico?.[key] ?? initial[key]])))
  const [validation, setValidation] = useState('')
  const [match, setMatch] = useState(null)
  const [checking, setChecking] = useState(false)
  const [checkError, setCheckError] = useState('')
  const [view, setView] = useState('form')
  const [details, setDetails] = useState(null)
  const [consulting, setConsulting] = useState(false)
  const request = useRef(null)
  const checkedKey = useRef(null)
  const keyFor = value => JSON.stringify([value.tipoDocumento.trim(), value.numeroDocumento.trim()])
  useEffect(() => () => request.current?.abort(), [])
  const specialty = value => especiales.find(e => e.idEspecialidad === value.idEspecialidad)?.nombre ||
    'Especialidad no disponible (ID ' + value.idEspecialidad + ')'

  async function verify(value = draft) {
    if (medico || !value.tipoDocumento.trim() || !value.numeroDocumento.trim()) return
    request.current?.abort()
    const controller = new AbortController()
    request.current = controller
    checkedKey.current = null
    setChecking(true); setCheckError(''); setMatch(null)
    try {
      const found = await verificarMedico(value.tipoDocumento, value.numeroDocumento, controller.signal)
      if (!controller.signal.aborted) {
        checkedKey.current = keyFor(value)
        setMatch(found)
        return { found }
      }
    } catch (err) {
      if (!controller.signal.aborted) setCheckError(err.message)
    } finally {
      if (!controller.signal.aborted) setChecking(false)
    }
  }
  async function showDetails() {
    if (consulting) return
    request.current?.abort()
    const controller = new AbortController()
    request.current = controller
    setConsulting(true); setCheckError('')
    try {
      const value = await obtenerMedico(match.idMedico, controller.signal)
      if (!controller.signal.aborted) { setDetails(value); setView('details') }
    } catch (err) {
      if (!controller.signal.aborted) setCheckError(err.message)
    } finally {
      if (!controller.signal.aborted) setConsulting(false)
    }
  }
  const eligible = especiales.some(e => e.idEspecialidad === Number(draft.idEspecialidad))
  function change({ target: { name, value } }) {
    const next = { ...draft, [name]: value }
    if (!medico && (name === 'tipoDocumento' || name === 'numeroDocumento')) {
      request.current?.abort(); checkedKey.current = null
      setMatch(null); setChecking(false); setCheckError('')
      if (name === 'tipoDocumento') verify(next)
    }
    setDraft(next)
    setValidation('')
  }
  function input(name, label, maxLength, required, type = 'text') {
    return <label className="field">{label}<input name={name} value={draft[name]} onChange={change}
      type={type} maxLength={maxLength} required={required}
      onBlur={name === 'numeroDocumento' && !medico ? () => verify() : undefined} /></label>
  }
  async function submit(event) {
    event.preventDefault()
    if (busy || checking || match || consulting) return
    const body = { ...draft, idEspecialidad: Number(draft.idEspecialidad) }
    for (const key of ['nombres', 'apellidos', 'tipoDocumento', 'numeroDocumento']) {
      body[key] = body[key].trim()
      if (!body[key]) { setValidation('Completa los datos de identificación sin dejarlos en blanco.'); return }
    }
    if (!eligible) { setValidation('Selecciona una especialidad activa.'); return }
    body.telefono = draft.telefono.trim() || null
    body.email = draft.email.trim() || null
    if (!medico && checkedKey.current !== keyFor(draft)) {
      const result = await verify()
      if (!result || result.found) return
    }
    onSave(body)
  }
  if (view === 'details') return <MedicoDetails medico={details} especialidad={specialty(details)}
    closeLabel="Volver al registro" onClose={() => setView('form')} />
  if (view === 'summary') return <Modal title="Coincidencia encontrada" description="Revisa el médico existente antes de continuar."
    busy={consulting} onClose={() => setView('form')} footer={<>
      <button className="button button--secondary" disabled={consulting} onClick={() => { setView('form'); setCheckError('') }}>Volver al formulario</button>
      <button className="button button--primary" disabled={consulting} onClick={showDetails}>{consulting ? 'Consultando…' : 'Ver detalles'}</button>
    </>}>
    <Notification message={checkError} />
    <dl className="patient-details">{[
      ['Documento', match.tipoDocumento + ' ' + match.numeroDocumento],
      ['Nombre', match.nombres + ' ' + match.apellidos], ['Especialidad', specialty(match)],
      ['Estado', match.estado], ['Teléfono', match.telefono], ['Correo electrónico', match.email],
    ].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value || 'No registrado'}</dd></div>)}</dl>
  </Modal>
  return <Modal title={medico ? 'Editar médico' : 'Registrar médico'} description="Completa los datos de identificación y la información profesional."
    busy={busy} onClose={onClose} footer={<>
      <button className="button button--secondary" disabled={busy} onClick={onClose}>Cancelar</button>
      <button className="button button--primary" type="submit" form={id} disabled={busy || checking || !!match || !!checkError || !especiales.length}>{busy ? 'Guardando…' : medico ? 'Guardar cambios' : 'Guardar médico'}</button>
    </>}>
    <Notification message={validation || error} />
    <Notification message={checkError} />
    {checkError && view === 'form' && <button type="button" className="text-button" onClick={() => verify()} disabled={checking}>Reintentar verificación</button>}
    <form id={id} onSubmit={submit}><fieldset className="form-content" disabled={busy}><div className="patient-fields">
      <fieldset className="field-group"><legend>Identificación</legend>
        <label className="field">Tipo de documento<select name="tipoDocumento" value={draft.tipoDocumento} required onChange={change}>
          <option value="">Selecciona un tipo</option>
          {[...new Set([...tipos, ...(medico?.tipoDocumento ? [medico.tipoDocumento] : [])])].map(type => <option key={type}>{type}</option>)}
        </select></label>
        {input('numeroDocumento', 'Número de documento', 30, true)}
        {checking && <p role="status" className="muted">Verificando documento…</p>}
        {match && <div className="match-notice" role="status">
          <p>Ya existe un médico con este tipo y número de documento.</p>
          <button type="button" className="text-button" onClick={() => setView('summary')}>Ver coincidencia</button>
        </div>}
        {input('nombres', 'Nombres', 100, true)}{input('apellidos', 'Apellidos', 100, true)}
      </fieldset>
      <fieldset className="field-group"><legend>Información profesional y contacto</legend>
        <label className="field">Especialidad<select name="idEspecialidad" value={eligible ? draft.idEspecialidad : ''} required onChange={change}>
          <option value="">Selecciona una especialidad activa</option>
          {especiales.map(e => <option key={e.idEspecialidad} value={e.idEspecialidad}>{e.nombre}</option>)}
        </select></label>
        {medico && !eligible && <p className="muted">La especialidad anterior no está disponible. Selecciona una activa.</p>}
        {input('telefono', 'Teléfono (opcional)', 20, false, 'tel')}
        {input('email', 'Correo electrónico (opcional)', 100, false, 'email')}
        <label className="field">Estado<select name="estado" value={draft.estado} onChange={change}>
          <option>Activo</option><option>Inactivo</option>
        </select></label>
      </fieldset>
    </div></fieldset></form>
  </Modal>
}
