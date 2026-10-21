import Modal from './Modal.jsx'
import Notification from './Notification.jsx'

export default function ConfirmDialog({ title, message, description, onCancel, onConfirm, busy, error }) {
  return <Modal title={title} onClose={onCancel} busy={busy} compact footer={<>
    <button className="button button--secondary" onClick={onCancel} disabled={busy}>Cancelar</button>
    <button className="button button--danger" onClick={onConfirm} disabled={busy}>{busy ? 'Desactivando…' : 'Desactivar'}</button>
  </>}>
    <p>{message}</p><p className="muted">{description}</p>
    <Notification message={error} />
  </Modal>
}
