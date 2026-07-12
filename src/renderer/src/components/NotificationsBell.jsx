import { useEffect, useRef, useState } from 'react'
import { Bell, AlertTriangle, XCircle, Wallet } from 'lucide-react'
import { fmt } from '../utils/format'

// جرس التنبيهات: نقص مخزون + نافد + عملاء عليهم ديون
function NotificationsBell({ data, onRefresh, onGoTo }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    function onDoc(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [])

  const count = data?.count || 0

  function goto(page) {
    setOpen(false)
    onGoTo?.(page)
  }

  return (
    <div className="notif-wrap" ref={ref}>
      <button
        className="topbar-icon"
        onClick={() => {
          setOpen((o) => !o)
          onRefresh?.()
        }}
        title="التنبيهات"
      >
        <Bell size={18} strokeWidth={1.9} />
        {count > 0 && <span className="topbar-badge">{count}</span>}
      </button>

      {open && (
        <div className="notif-panel">
          <div className="notif-head">التنبيهات {count > 0 && <span>({count})</span>}</div>
          {count === 0 && <div className="notif-empty">لا توجد تنبيهات 👍</div>}

          {data?.outOfStock.map((p, i) => (
            <button className="notif-item" key={'o' + i} onClick={() => goto('inventory')}>
              <span className="notif-ico bad"><XCircle size={16} /></span>
              <span>نفد من المخزون: <b>{p.name}</b></span>
            </button>
          ))}
          {data?.lowStock.map((p, i) => (
            <button className="notif-item" key={'l' + i} onClick={() => goto('inventory')}>
              <span className="notif-ico warn"><AlertTriangle size={16} /></span>
              <span>مخزون منخفض: <b>{p.name}</b> ({p.quantity})</span>
            </button>
          ))}
          {data?.debtors.map((c, i) => (
            <button className="notif-item" key={'d' + i} onClick={() => goto('debts')}>
              <span className="notif-ico debt"><Wallet size={16} /></span>
              <span>دين على <b>{c.name}</b>: {fmt(c.balance)} ج.م</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export default NotificationsBell
