import { useEffect, useState } from 'react'
import { Wallet, Search, User, Users, Receipt, X, HandCoins, ChevronLeft } from 'lucide-react'
import { fmt } from '../utils/format'
import { useToast } from '../hooks/useToast'
import Toast from '../components/Toast'
import Modal from '../components/Modal'

const dt = (s) => new Date(s + 'Z').toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' })

function DebtsPage() {
  const [debtors, setDebtors] = useState([])
  const [summary, setSummary] = useState(null)
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState(null)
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
                  <span className="debt-amount">{fmt(c.balance)} ج.م</span>
                </td>
                <td>
                  <button className="btn-mini primary" onClick={() => setSelected(c)}>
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

      {selected && (
        <CustomerModal
          customer={selected}
          onClose={() => setSelected(null)}
          onChanged={load}
          showToast={showToast}
        />
      )}

      <Toast toast={toast} />
    </div>
  )
}

function CustomerModal({ customer, onClose, onChanged, showToast }) {
  const [data, setData] = useState(null)
  const [pay, setPay] = useState('')

  async function reload() {
    const [invoices, payments, balance] = await Promise.all([
      window.api.debts.invoices(customer.id),
      window.api.debts.payments(customer.id),
      window.api.debts.balance(customer.id)
    ])
    setData({ invoices, payments, balance })
  }

  useEffect(() => {
    reload()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [customer.id])

  async function settle(e) {
    e.preventDefault()
    const amount = parseFloat(pay)
    if (!(amount > 0)) return showToast('اكتب مبلغ صحيح', 'error')
    if (data && amount > data.balance + 0.005) return showToast('المبلغ أكبر من الدين', 'error')
    try {
      await window.api.debts.addPayment(customer.id, amount)
      setPay('')
      showToast('تم تسجيل السداد', 'success')
      await reload()
      onChanged()
    } catch {
      showToast('حصل خطأ', 'error')
    }
  }

  function fillAll() {
    if (data) setPay(String(data.balance.toFixed(2)))
  }

  return (
    <Modal open onClose={onClose} width={520}>
      <div className="cust-modal">
        <div className="invd-head">
          <h3><User size={18} /> {customer.name}</h3>
          <button type="button" className="modal-x" onClick={onClose}><X size={18} /></button>
        </div>

        <div className="cust-balance">
          <span>إجمالي الدين الحالي</span>
          <strong>{data ? `${fmt(data.balance)} ج.م` : '...'}</strong>
        </div>

        {/* تسجيل سداد */}
        <form className="settle-form" onSubmit={settle}>
          <div className="fld" style={{ flex: 1, marginBottom: 0 }}>
            <HandCoins size={18} className="fld-ico" />
            <input type="number" step="0.01" value={pay} onChange={(e) => setPay(e.target.value)} placeholder="مبلغ السداد" />
          </div>
          <button type="button" className="btn-secondary" onClick={fillAll}>الكل</button>
          <button type="submit" className="btn-primary">تسجيل سداد</button>
        </form>

        <div className="cust-cols">
          {/* الفواتير */}
          <div className="cust-col">
            <div className="cust-col-title"><Receipt size={15} /> فواتير الآجل</div>
            <div className="cust-list">
              {data?.invoices.filter((i) => i.remaining > 0.005).length === 0 && (
                <div className="empty-row">لا توجد فواتير آجل مفتوحة</div>
              )}
              {data?.invoices.map((inv) => (
                <div className="cust-row" key={inv.id}>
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
                </div>
              ))}
            </div>
          </div>

          {/* السداد */}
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
    </Modal>
  )
}

export default DebtsPage
