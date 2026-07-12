import Modal from './Modal'

// نافذة تأكيد أنيقة بدل confirm() المتصفح
function ConfirmDialog({ open, title, message, confirmText = 'تأكيد', cancelText = 'إلغاء', danger, onConfirm, onCancel }) {
  return (
    <Modal open={open} onClose={onCancel} width={400}>
      <div className="confirm-body">
        <div className={`confirm-icon ${danger ? 'danger' : ''}`}>{danger ? '🗑️' : '❓'}</div>
        <h3>{title}</h3>
        {message && <p>{message}</p>}
      </div>
      <div className="confirm-actions">
        <button className="btn-ghost" onClick={onCancel}>
          {cancelText}
        </button>
        <button className={danger ? 'btn-danger' : 'btn-primary'} onClick={onConfirm}>
          {confirmText}
        </button>
      </div>
    </Modal>
  )
}

export default ConfirmDialog
