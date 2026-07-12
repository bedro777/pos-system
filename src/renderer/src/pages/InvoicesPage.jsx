import { useEffect, useState } from 'react'
import { Search, Eye, Printer, Receipt, X, Banknote, Smartphone, RotateCcw } from 'lucide-react'
import { fmt } from '../utils/format'
import { printReceipt } from '../utils/printReceipt'
import { useToast } from '../hooks/useToast'
import Toast from '../components/Toast'
import Modal from '../components/Modal'

const todayStr = () => new Date().toLocaleDateString('en-CA') // YYYY-MM-DD

const STATUS = {
  paid: { label: 'مدفوعة', cls: 'ok' },
  partial: { label: 'استرجاع جزئي', cls: 'warn' },
  returned: { label: 'مرتجعة', cls: 'bad' }
}

function InvoicesPage() {
  const [search, setSearch] = useState('')
  const [from, setFrom] = useState(todayStr())
  const [to, setTo] = useState(todayStr())
  const [rows, setRows] = useState([])
  const [details, setDetails] = useState(null)
  const [returnMode, setReturnMode] = useState(false)
  const [retQty, setRetQty] = useState({})
  const [storeName, setStoreName] = useState('كاشير مصر')
  const { toast, showToast } = useToast()

  async function load() {
    setRows(await window.api.invoices.list({ search, from, to }))
  }

  useEffect(() => {
    window.api.settings.get().then((s) => setStoreName(s.store_name))
  }, [])

  useEffect(() => {
    const t = setTimeout(load, 200)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, from, to])

  async function openDetails(id) {
    setReturnMode(false)
    setRetQty({})
    setDetails(await window.api.invoices.details(id))
  }

  function printInvoice(data) {
    printReceipt({ ...data, storeName })
  }

  function setQty(itemId, val, max) {
    const q = Math.max(0, Math.min(Number(val) || 0, max))
    setRetQty((m) => ({ ...m, [itemId]: q }))
  }

  function returnAll() {
    const m = {}
    details.items.forEach((it) => {
      m[it.id] = it.quantity - it.returned_qty
    })
    setRetQty(m)
  }

  async function confirmReturn() {
    const lines = details.items
      .map((it) => ({ itemId: it.id, qty: retQty[it.id] || 0 }))
      .filter((l) => l.qty > 0)
    if (lines.length === 0) {
      showToast('اختر الكمية المراد استرجاعها', 'error')
      return
    }
    try {
      await window.api.invoices.return(details.id, lines)
      showToast('تم الاسترجاع بنجاح', 'success')
      const fresh = await window.api.invoices.details(details.id)
      setDetails(fresh)
      setReturnMode(false)
      setRetQty({})
      await load()
    } catch (err) {
      showToast('حصل خطأ أثناء الاسترجاع', 'error')
    }
  }

  return (
    <div className="page-scroll">
      <h1 className="page-title">
        <Receipt size={22} strokeWidth={2} /> الفواتير
      </h1>

      {/* الفلاتر */}
      <div className="inv-filters">
        <div className="inv-search">
          <Search size={17} className="search-ico" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="بحث برقم الفاتورة..."
          />
        </div>
        <div className="inv-date">
          <label>من</label>
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        </div>
        <div className="inv-date">
          <label>إلى</label>
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
        <span className="count-badge">{rows.length} فاتورة</span>
      </div>

      {/* الجدول */}
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>رقم الفاتورة</th>
              <th>التاريخ</th>
              <th>طريقة الدفع</th>
              <th>الإجمالي</th>
              <th>الحالة</th>
              <th>عرض</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const st = STATUS[r.status] || STATUS.paid
              return (
                <tr key={r.id}>
                  <td className="inv-no">#{r.day_seq}</td>
                  <td>{new Date(r.created_at + 'Z').toLocaleString('ar-EG')}</td>
                  <td>
                    <span className="pay-chip">
                      {r.payment_method === 'فودافون كاش' ? <Smartphone size={14} /> : <Banknote size={14} />}
                      {r.payment_method}
                    </span>
                  </td>
                  <td className="inv-total">{fmt(r.total)} ج.م</td>
                  <td>
                    <span className={`status-badge ${st.cls}`}>{st.label}</span>
                  </td>
                  <td>
                    <button className="btn-view" onClick={() => openDetails(r.id)}>
                      <Eye size={16} /> عرض
                    </button>
                  </td>
                </tr>
              )
            })}
            {rows.length === 0 && (
              <tr>
                <td colSpan={6} className="empty-row">لا توجد فواتير في الفترة المحددة</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* تفاصيل الفاتورة */}
      <Modal open={!!details} onClose={() => setDetails(null)} width={460}>
        {details && (
          <div className="inv-details">
            <div className="invd-head">
              <div>
                <h3>فاتورة #{details.day_seq}</h3>
                <small>{new Date(details.created_at + 'Z').toLocaleString('ar-EG')}</small>
              </div>
              <button className="modal-x" onClick={() => setDetails(null)}>
                <X size={18} />
              </button>
            </div>

            <div className="invd-items">
              {details.items.map((it) => {
                const remaining = it.quantity - it.returned_qty
                return (
                  <div className="invd-row" key={it.id}>
                    <span className="invd-name">
                      {it.product_name}
                      {it.returned_qty > 0 && (
                        <span className="ret-tag">مسترجع: {it.returned_qty}</span>
                      )}
                    </span>
                    {returnMode ? (
                      <div className="ret-controls">
                        <input
                          type="number"
                          min="0"
                          max={remaining}
                          value={retQty[it.id] || 0}
                          disabled={remaining <= 0}
                          onChange={(e) => setQty(it.id, e.target.value, remaining)}
                        />
                        <span className="ret-max">/ {remaining}</span>
                      </div>
                    ) : (
                      <>
                        <span className="invd-qty">
                          {it.is_weight
                            ? `${fmt(it.unit_price)}/كيلو × ${Math.round(it.quantity * 1000)} جم`
                            : `${fmt(it.unit_price)} × ${it.quantity}`}
                        </span>
                        <span className="invd-line">{fmt(it.line_total)}</span>
                      </>
                    )}
                  </div>
                )
              })}
            </div>

            <div className="invd-total">
              <span>الإجمالي</span>
              <strong>{fmt(details.total)} ج.م</strong>
            </div>
            {details.returned_amount > 0 && (
              <div className="invd-pay" style={{ color: 'var(--danger)' }}>
                مسترجع: {fmt(details.returned_amount)} ج.م
              </div>
            )}
            <div className="invd-pay">طريقة الدفع: {details.payment_method}</div>

            {returnMode ? (
              <div className="invd-actions">
                <button className="btn-secondary" onClick={() => setReturnMode(false)}>إلغاء</button>
                <button className="btn-secondary" onClick={returnAll}>استرجاع الكل</button>
                <button className="btn-danger" onClick={confirmReturn}>تأكيد الاسترجاع</button>
              </div>
            ) : (
              <div className="invd-actions">
                <button className="btn-primary" onClick={() => printInvoice(details)}>
                  <Printer size={16} /> إعادة طباعة
                </button>
                <button
                  className="btn-return"
                  disabled={details.status === 'returned'}
                  onClick={() => setReturnMode(true)}
                >
                  <RotateCcw size={16} /> استرجاع
                </button>
              </div>
            )}
          </div>
        )}
      </Modal>

      <Toast toast={toast} />
    </div>
  )
}

export default InvoicesPage
