import { useEffect, useState } from 'react'
import { Wallet, Search, User, Users, Receipt, X, HandCoins, Package, ChevronLeft } from 'lucide-react'
import { fmt } from '../utils/format'
import { useToast } from '../hooks/useToast'
import Toast from '../components/Toast'
import Modal from '../components/Modal'

const dt = (s) => new Date(s + 'Z').toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' })

function DebtsPage() {
  const [debtors, setDebtors] = useState([])
  const [summary, setSummary] = useState(null)
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState(null) // عميل للتفاصيل
  const [settleFor, setSettleFor] = useState(null) // عميل للسداد
  const { toast, showToast } = useToast()

  async function load() {
    const [rows, sum] = await Promise.all([window.api.debts.list(search), window.api.debts.summary()])
    setDebtors(rows)
    setSummary(sum)
  }

  useEffect(() => {
    const t = setTimeout(load, 200)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search])

  return (
    <div className="page-scroll">
      <h1 className="page-title">
        <Wallet size={22} strokeWidth={2} /> الديون
      </h1>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon red"><Wallet size={24} /></div>
          <div className="stat-info">
            <span className="stat-label">إجمالي الديون</span>
            <span className="stat-value">{summary ? `${fmt(summary.totalDebt)} ج.م` : '—'}</span>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon amber"><Users size={24} /></div>
          <div className="stat-info">
            <span className="stat-label">عملاء عليهم ديون</span>
            <span className="stat-value">{summary?.debtorsCount ?? '—'}</span>
          </div>
        </div>
      </div>

      <div className="inv-filters">
        <div className="inv-search">
          <Search size={17} className="search-ico" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="بحث باسم العميل..." />
        </div>
        <span className="count-badge">{debtors.length} عميل</span>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>العميل</th>
              <th>المبلغ المستحق</th>
              <th>إجراءات</th>
            </tr>
          </thead>
          <tbody>
            {debtors.map((c) => (
              <tr key={c.id}>
                <td>
                  <div className="ti-cell">
                    <span className="ti-icon"><User size={16} /></span>
                    {c.name}
                  </div>
                </td>
                <td>
                  <div className="debt-cell">
                    <span className="debt-amount">{fmt(c.balance)} ج.م</span>
                    <button className="btn-mini pay" onClick={() => setSettleFor(c)}>
                      <HandCoins size={15} /> سداد
                    </button>
                  </div>
                </td>
                <td>
                  <button className="btn-mini" onClick={() => setSelected(c)}>
                    التفاصيل <ChevronLeft size={15} />
                  </button>
                </td>
              </tr>
            ))}
            {debtors.length === 0 && (
              <tr>
                <td colSpan={3} className="empty-row">لا يوجد عملاء عليهم ديون</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {settleFor && (
        <SettleModal
          customer={settleFor}
          onClose={() => setSettleFor(null)}
          onDone={() => { setSettleFor(null); load() }}
          showToast={showToast}
        />
      )}

      {selected && (
        <CustomerModal customer={selected} onClose={() => setSelected(null)} />
      )}

      <Toast toast={toast} />
    </div>
  )
}

// نافذة تسجيل السداد (بره، جنب المبلغ)
function SettleModal({ customer, onClose, onDone, showToast }) {
  const [balance, setBalance] = useState(customer.balance)
  const [pay, setPay] = useState('')

  useEffect(() => {
    window.api.debts.balance(customer.id).then(setBalance)
  }, [customer.id])

  async function submit(e) {
    e.preventDefault()
    const amount = parseFloat(pay)
    if (!(amount > 0)) return showToast('اكتب مبلغ صحيح', 'error')
    if (amount > balance + 0.005) return showToast('المبلغ أكبر من الدين', 'error')
    try {
      await window.api.debts.addPayment(customer.id, amount)
      showToast('تم تسجيل السداد', 'success')
      onDone()
    } catch {
      showToast('حصل خطأ', 'error')
    }
  }

  return (
    <Modal open onClose={onClose} width={400}>
      <form className="inv-modal" onSubmit={submit}>
        <div className="invd-head">
          <h3><HandCoins size={18} /> سداد — {customer.name}</h3>
          <button type="button" className="modal-x" onClick={onClose}><X size={18} /></button>
        </div>
        <div className="cust-balance" style={{ marginBottom: 14 }}>
          <span>الدين الحالي</span>
          <strong>{fmt(balance)} ج.م</strong>
        </div>
        <div className="field">
          <label>مبلغ السداد</label>
          <input autoFocus type="number" step="0.01" value={pay} onChange={(e) => setPay(e.target.value)} placeholder="0.00" />
        </div>
        <div className="invd-actions">
          <button type="button" className="btn-secondary" onClick={() => setPay(String(balance.toFixed(2)))}>سداد الكل</button>
          <button type="submit" className="btn-primary">تسجيل سداد</button>
        </div>
      </form>
    </Modal>
  )
}

// نافذة تفاصيل العميل: الفواتير + سجل السداد (الفاتورة قابلة للضغط)
function CustomerModal({ customer, onClose }) {
  const [data, setData] = useState(null)
  const [invoiceId, setInvoiceId] = useState(null)

  useEffect(() => {
    Promise.all([
      window.api.debts.invoices(customer.id),
      window.api.debts.payments(customer.id)
    ]).then(([invoices, payments]) => setData({ invoices, payments }))
  }, [customer.id])

  return (
    <Modal open onClose={onClose} width={560}>
      <div className="cust-modal">
        <div className="invd-head">
          <h3><User size={18} /> {customer.name}</h3>
          <button type="button" className="modal-x" onClick={onClose}><X size={18} /></button>
        </div>

        <div className="cust-cols">
          <div className="cust-col">
            <div className="cust-col-title"><Receipt size={15} /> الفواتير</div>
            <div className="cust-list">
              {data?.invoices.length === 0 && <div className="empty-row">لا توجد فواتير</div>}
              {data?.invoices.map((inv) => (
                <button className="cust-row clickable" key={inv.id} onClick={() => setInvoiceId(inv.id)}>
                  <div className="cr-main">
                    <b>فاتورة #{inv.day_seq}</b>
                    <small>{dt(inv.created_at)}</small>
                  </div>
                  <div className="cr-amounts">
                    <span>الإجمالي: {fmt(inv.total)}</span>
                    <span className={inv.remaining > 0.005 ? 'cr-remain' : 'cr-done'}>
                      متبقي: {fmt(inv.remaining)}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="cust-col">
            <div className="cust-col-title"><HandCoins size={15} /> سجل السداد</div>
            <div className="cust-list">
              {data?.payments.length === 0 && <div className="empty-row">لا يوجد سداد بعد</div>}
              {data?.payments.map((p) => (
                <div className="cust-row" key={p.id}>
                  <small>{dt(p.created_at)}</small>
                  <span className="cr-paid">+ {fmt(p.amount)} ج.م</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {invoiceId && <InvoiceDetailsModal id={invoiceId} onClose={() => setInvoiceId(null)} />}
    </Modal>
  )
}

// تفاصيل الفاتورة (الأصناف) لما تدوس عليها
function InvoiceDetailsModal({ id, onClose }) {
  const [inv, setInv] = useState(null)
  useEffect(() => {
    window.api.invoices.details(id).then(setInv)
  }, [id])

  return (
    <Modal open onClose={onClose} width={440}>
      {inv && (
        <div className="inv-details">
          <div className="invd-head">
            <h3>فاتورة #{inv.day_seq}</h3>
            <button type="button" className="modal-x" onClick={onClose}><X size={18} /></button>
          </div>
          <div className="invd-sub">{dt(inv.created_at)} • {inv.payment_method}</div>
          <div className="invd-items">
            {inv.items.map((it) => (
              <div className="invd-row" key={it.id}>
                <span className="invd-name">
                  <span className="ti-icon" style={{ width: 28, height: 28 }}><Package size={14} /></span>
                  {it.product_name}
                </span>
                <span className="invd-qty">
                  {it.is_weight
                    ? `${fmt(it.unit_price)}/كيلو × ${Math.round(it.quantity * 1000)} جم`
                    : `${fmt(it.unit_price)} × ${it.quantity}`}
                </span>
                <span className="invd-line">{fmt(it.line_total)}</span>
              </div>
            ))}
          </div>
          <div className="invd-total">
            <span>الإجمالي</span>
            <strong>{fmt(inv.total)} ج.م</strong>
          </div>
          {inv.returned_amount > 0 && (
            <div className="invd-pay" style={{ color: 'var(--danger)' }}>مسترجع: {fmt(inv.returned_amount)} ج.م</div>
          )}
          <div className="invd-pay">المدفوع وقت البيع: {fmt(inv.paid_amount || 0)} ج.م</div>
          <div className="invd-pay" style={{ color: 'var(--danger)', fontWeight: 700 }}>
            المتبقي: {fmt(inv.total - inv.returned_amount - (inv.paid_amount || 0))} ج.م
          </div>
        </div>
      )}
    </Modal>
  )
}

export default DebtsPage
