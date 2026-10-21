export default function Notification({ message, type = 'error', onDismiss }) {
  if (!message) return null
  return <div className={`notification notification--${type}`} role={type === 'error' ? 'alert' : 'status'}>
    <span>{message}</span>
    {onDismiss && <button type="button" className="icon-button" aria-label="Cerrar mensaje" onClick={onDismiss}>×</button>}
  </div>
}
