import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Search, Eye, Printer, Receipt, X, Banknote, Smartphone } from 'lucide-react'
import { fmt } from '../utils/format'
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
  const [receipt, setReceipt] = useState(null)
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

  // الطباعة تشتغل بعد ما الإيصال يترسم
  useEffect(() => {
    if (!receipt) return
    const t = setTimeout(() => window.print(), 80)
    return () => clearTimeout(t)
  }, [receipt])

  async function openDetails(id) {
    setDetails(await window.api.invoices.details(id))
  }

  function printInvoice(data) {
    setReceipt({ ...data, storeName })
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
              {details.items.map((it) => (
                <div className="invd-row" key={it.id}>
                  <span className="invd-name">{it.product_name}</span>
                  <span className="invd-qty">{fmt(it.unit_price)} × {it.quantity}</span>
                  <span className="invd-line">{fmt(it.line_total)}</span>
                </div>
              ))}
            </div>

            <div className="invd-total">
              <span>الإجمالي</span>
              <strong>{fmt(details.total)} ج.م</strong>
            </div>
            <div className="invd-pay">طريقة الدفع: {details.payment_method}</div>

            <div className="invd-actions">
              <button className="btn-primary" onClick={() => printInvoice(details)}>
                <Printer size={16} /> إعادة طباعة
              </button>
            </div>
          </div>
        )}
      </Modal>

      {receipt && <ReceiptPrint data={receipt} />}
      <Toast toast={toast} />
    </div>
  )
}

// إيصال الطباعة (بيتطبع فقط)
function ReceiptPrint({ data }) {
  return createPortal(
    <div className="print-receipt">
      <div className="rc-store">{data.storeName}</div>
      <div className="rc-line">فاتورة رقم: {data.day_seq}</div>
      <div className="rc-line">{new Date(data.created_at + 'Z').toLocaleString('ar-EG')}</div>
      <div className="rc-sep" />
      {data.items.map((it) => (
        <div className="rc-item" key={it.id}>
          <div className="rc-item-name">{it.product_name}</div>
          <div className="rc-item-row">
            <span>{fmt(it.unit_price)} × {it.quantity}</span>
            <span>{fmt(it.line_total)}</span>
          </div>
        </div>
      ))}
      <div className="rc-sep" />
      <div className="rc-total">
        <span>الإجمالي</span>
        <span>{fmt(data.total)} ج.م</span>
      </div>
      <div className="rc-pay">{data.payment_method}</div>
      <div className="rc-sep" />
      <div className="rc-thanks">شكرًا لزيارتكم 🙏</div>
    </div>,
    document.body
  )
}

export default InvoicesPage
