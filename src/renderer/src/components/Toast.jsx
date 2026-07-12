import { CheckCircle2, AlertTriangle, Info } from 'lucide-react'

// إشعار منبثق موحّد الشكل
function Toast({ toast }) {
  if (!toast) return null
  const Icon = { success: CheckCircle2, error: AlertTriangle, info: Info }[toast.type] || Info
  return (
    <div className={`toast ${toast.type}`} key={toast.id}>
      <Icon size={18} strokeWidth={2} />
      {toast.text}
    </div>
  )
}

export default Toast
