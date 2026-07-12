// إشعار منبثق موحّد الشكل
function Toast({ toast }) {
  if (!toast) return null
  const icon = { success: '✅', error: '⚠️', info: 'ℹ️' }[toast.type] || 'ℹ️'
  return (
    <div className={`toast ${toast.type}`} key={toast.id}>
      <span className="toast-ico">{icon}</span>
      {toast.text}
    </div>
  )
}

export default Toast
