import { useEffect, useState } from 'react'
import { Banknote, Smartphone, Clock, Wallet, User, Split as SplitIcon } from 'lucide-react'
import Modal from './Modal'
import { fmt } from '../utils/format'

// نافذة الدفع: كاش (نقدي/فودافون) أو آجل (كلي/جزئي مع العميل)
function PaymentModal({ open, total, onConfirm, onClose }) {
  const [payType, setPayType] = useState('cash')
  const [method, setMethod] = useState('نقدي')
  const [paid, setPaid] = useState('')
  const [splitCash, setSplitCash] = useState('')
  const [splitWallet, setSplitWallet] = useState('')

  // الآجل
  const [creditKind, setCreditKind] = useState('full') // full | partial
  const [partialPaid, setPartialPaid] = useState('')
  const [custName, setCustName] = useState('')
  const [custId, setCustId] = useState(null)
  const [custResults, setCustResults] = useState([])
  const [custOpen, setCustOpen] = useState(false)

  useEffect(() => {
    if (open) {
      setPayType('cash')
      setMethod('نقدي')
      setPaid(String(total.toFixed(2)))
      setSplitCash('')
      setSplitWallet('')
      setCreditKind('full')
      setPartialPaid('')
      setCustName('')
      setCustId(null)
      setCustResults([])
      setCustOpen(false)
    }
  }, [open, total])

  // بحث العملاء أثناء الكتابة
  useEffect(() => {
    if (payType !== 'credit') return
    let alive = true
    window.api.debts.search(custName).then((rows) => {
      if (alive) setCustResults(rows.slice(0, 6))
    })
    return () => {
      alive = false
    }
  }, [custName, payType])

  const paidNum = parseFloat(paid) || 0
  const change = paidNum - total
  const enough = paidNum >= total

  // الدفع المقسّم — لازم يغطّي المطلوب، والزيادة تبقى فكة للعميل
  const cashPart = parseFloat(splitCash) || 0
  const walletPart = parseFloat(splitWallet) || 0
  const splitSum = cashPart + walletPart
  const splitEnough = splitSum >= total - 0.01
  const cashOk = method === 'مقسّم' ? splitEnough : enough

  const partialNum = parseFloat(partialPaid) || 0
  const paidNow = creditKind === 'full' ? 0 : partialNum
  const remaining = total - paidNow
  const creditValid = custName.trim() && paidNow >= 0 && paidNow < total

  function pickCustomer(c) {
    setCustName(c.name)
    setCustId(c.id)
    setCustOpen(false)
  }

  function confirm() {
    if (payType === 'cash') {
      if (!cashOk) return
      if (method === 'مقسّم') {
        // الفودافون بياخد قيمته، والنقدي يغطّي الباقي (الزيادة فكة للعميل)
        const wRec = Math.min(walletPart, total)
        const cRec = total - wRec
        onConfirm({
          method: 'مقسّم',
          type: 'cash',
          paidAmount: total,
          splits: [
            { method: 'نقدي', amount: cRec },
            { method: 'فودافون كاش', amount: wRec }
          ]
        })
      } else {
        onConfirm({ method, type: 'cash', paidAmount: paidNum, splits: [{ method, amount: total }] })
      }
    } else {
      if (!creditValid) return
      onConfirm({
        method: 'آجل',
        type: 'credit',
        paidAmount: paidNow,
        customerId: custId,
        customerName: custName.trim()
      })
    }
  }

  return (
    <Modal open={open} onClose={onClose} width={430}>
      <div className="pay-modal">
        <div className="pay-total">
          <span>المطلوب</span>
          <strong>{fmt(total)} ج.م</strong>
        </div>

        {/* نوع الدفع */}
        <div className="pay-types">
          <button className={`pay-type ${payType === 'cash' ? 'active' : ''}`} onClick={() => setPayType('cash')}>
            <Wallet size={18} /> كاش
          </button>
          <button className={`pay-type ${payType === 'credit' ? 'active' : ''}`} onClick={() => setPayType('credit')}>
            <Clock size={18} /> آجل
          </button>
        </div>

        {payType === 'cash' ? (
          <>
            <div className="pay-methods pay-methods-3">
              <button className={`pay-method ${method === 'نقدي' ? 'sel' : ''}`} onClick={() => setMethod('نقدي')}>
                <Banknote size={18} /> نقدي
              </button>
              <button className={`pay-method ${method === 'فودافون كاش' ? 'sel' : ''}`} onClick={() => setMethod('فودافون كاش')}>
                <Smartphone size={18} /> فودافون
              </button>
              <button className={`pay-method ${method === 'مقسّم' ? 'sel' : ''}`} onClick={() => setMethod('مقسّم')}>
                <SplitIcon size={18} /> مقسّم
              </button>
            </div>

            {method === 'مقسّم' ? (
              <>
                <label className="fld-label" style={{ marginBottom: 8 }}>نقدي</label>
                <input className="pay-input" type="number" step="0.01" value={splitCash} onChange={(e) => setSplitCash(e.target.value)} placeholder="0.00" autoFocus />
                <label className="fld-label" style={{ margin: '12px 0 8px' }}>فودافون كاش</label>
                <input className="pay-input" type="number" step="0.01" value={splitWallet} onChange={(e) => setSplitWallet(e.target.value)} placeholder="0.00" />
                <div className={`pay-change ${splitEnough ? '' : 'short'}`}>
                  <span>{splitEnough ? 'المتبقي للعميل' : 'ناقص'}</span>
                  <strong>{fmt(Math.abs(splitSum - total))} ج.م</strong>
                </div>
              </>
            ) : (
              <>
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
              </>
            )}
          </>
        ) : (
          <>
            {/* كلي / جزئي */}
            <div className="pay-methods">
              <button className={`pay-method ${creditKind === 'full' ? 'sel' : ''}`} onClick={() => setCreditKind('full')}>
                آجل كلي
              </button>
              <button className={`pay-method ${creditKind === 'partial' ? 'sel' : ''}`} onClick={() => setCreditKind('partial')}>
                آجل جزئي
              </button>
            </div>

            {/* العميل */}
            <label className="fld-label" style={{ marginBottom: 8 }}>العميل</label>
            <div className="fld" style={{ marginBottom: 14 }}>
              <User size={18} className="fld-ico" />
              <input
                value={custName}
                onChange={(e) => {
                  setCustName(e.target.value)
                  setCustId(null)
                  setCustOpen(true)
                }}
                onFocus={() => setCustOpen(true)}
                onBlur={() => setTimeout(() => setCustOpen(false), 150)}
                placeholder="اكتب اسم العميل (قديم أو جديد)"
              />
              {custOpen && custResults.length > 0 && (
                <div className="user-dropdown">
                  {custResults.map((c) => (
                    <button type="button" key={c.id} className="ud-item" onMouseDown={() => pickCustomer(c)}>
                      <span className="ud-avatar">{c.name.charAt(0)}</span>
                      <span className="ud-text">
                        <span className="ud-name">{c.name}</span>
                        <span className="ud-role">
                          {c.balance > 0.005 ? `عليه ${fmt(c.balance)} ج.م` : 'لا يوجد دين'}
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {creditKind === 'partial' && (
              <>
                <label className="fld-label" style={{ marginBottom: 8 }}>المدفوع الآن</label>
                <input
                  className="pay-input"
                  type="number"
                  step="0.01"
                  value={partialPaid}
                  onChange={(e) => setPartialPaid(e.target.value)}
                  placeholder="0.00"
                />
              </>
            )}

            <div className="pay-change">
              <span>الآجل (يتسجّل على العميل)</span>
              <strong>{fmt(remaining)} ج.م</strong>
            </div>
          </>
        )}

        <div className="pay-actions">
          <button className="btn-secondary" onClick={onClose}>إلغاء</button>
          <button
            className="btn-pay-confirm"
            disabled={payType === 'cash' ? !cashOk : !creditValid}
            onClick={confirm}
          >
            {payType === 'cash' ? 'تأكيد الدفع' : 'تأكيد الآجل'}
          </button>
        </div>
      </div>
    </Modal>
  )
}

export default PaymentModal
