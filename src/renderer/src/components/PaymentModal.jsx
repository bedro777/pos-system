import { useEffect, useState } from 'react'
import { Banknote, Smartphone, Clock, Wallet } from 'lucide-react'
import Modal from './Modal'
import { fmt } from '../utils/format'

// نافذة الدفع: كاش (نقدي/فودافون كاش) مع المدفوع والمتبقي، والآجل مع الديون لاحقًا
function PaymentModal({ open, total, onConfirm, onClose }) {
  const [method, setMethod] = useState('نقدي')
  const [paid, setPaid] = useState('')

  useEffect(() => {
    if (open) {
      setMethod('نقدي')
      setPaid(String(total.toFixed(2)))
    }
  }, [open, total])

  const paidNum = parseFloat(paid) || 0
  const change = paidNum - total
  const enough = paidNum >= total

  function confirm() {
    if (!enough) return
    onConfirm({ method, type: 'cash', paidAmount: paidNum })
  }

  return (
    <Modal open={open} onClose={onClose} width={420}>
      <div className="pay-modal">
        <div className="pay-total">
          <span>المطلوب</span>
          <strong>{fmt(total)} ج.م</strong>
        </div>

        {/* نوع الدفع */}
        <div className="pay-types">
          <button className="pay-type active">
            <Wallet size={18} /> كاش
          </button>
          <button className="pay-type disabled" disabled>
            <Clock size={18} /> آجل
            <span className="pay-soon">مع الديون قريبًا</span>
          </button>
        </div>

        {/* طريقة الكاش */}
        <div className="pay-methods">
          <button
            className={`pay-method ${method === 'نقدي' ? 'sel' : ''}`}
            onClick={() => setMethod('نقدي')}
          >
            <Banknote size={20} /> نقدي
          </button>
          <button
            className={`pay-method ${method === 'فودافون كاش' ? 'sel' : ''}`}
            onClick={() => setMethod('فودافون كاش')}
          >
            <Smartphone size={20} /> فودافون كاش
          </button>
        </div>

        {/* المدفوع والمتبقي */}
        <label className="fld-label" style={{ marginBottom: 8 }}>المبلغ المدفوع</label>
        <input
          className="pay-input"
          type="number"
          step="0.01"
          value={paid}
          onChange={(e) => setPaid(e.target.value)}
          autoFocus
          onFocus={(e) => e.target.select()}
        />

        <div className={`pay-change ${enough ? '' : 'short'}`}>
          <span>{enough ? 'المتبقي (الباقي للعميل)' : 'ناقص'}</span>
          <strong>{fmt(Math.abs(change))} ج.م</strong>
        </div>

        <div className="pay-actions">
          <button className="btn-secondary" onClick={onClose}>إلغاء</button>
          <button className="btn-pay-confirm" disabled={!enough} onClick={confirm}>
            تأكيد الدفع
          </button>
        </div>
      </div>
    </Modal>
  )
}

export default PaymentModal
