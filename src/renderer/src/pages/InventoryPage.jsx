import { useEffect, useMemo, useState } from 'react'
import {
  Boxes,
  Search,
  Plus,
  ClipboardCheck,
  History,
  TrendingUp,
  AlertTriangle,
  XCircle,
  Package,
  X
} from 'lucide-react'
import { fmt } from '../utils/format'
import { useToast } from '../hooks/useToast'
import Toast from '../components/Toast'
import Modal from '../components/Modal'

function statusOf(p) {
  if (p.quantity <= 0) return { key: 'out', label: 'منتهي', cls: 'bad' }
  if (p.quantity <= p.low_stock_threshold) return { key: 'low', label: 'منخفض', cls: 'warn' }
  return { key: 'in', label: 'متوفر', cls: 'ok' }
}

const REASON_STYLE = {
  بيع: 'neg',
  استرجاع: 'pos',
  توريد: 'pos',
  جرد: 'neutral'
}

function InventoryPage() {
  const [products, setProducts] = useState([])
  const [summary, setSummary] = useState(null)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [modal, setModal] = useState(null) // { type:'add'|'take'|'moves', product }
  const { toast, showToast } = useToast()

  async function load() {
    const [rows, sum] = await Promise.all([
      window.api.products.list(search),
      window.api.inventory.summary()
    ])
    setProducts(rows)
    setSummary(sum)
  }

  useEffect(() => {
    const t = setTimeout(load, 200)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search])

  const filtered = useMemo(() => {
    if (filter === 'all') return products
    return products.filter((p) => statusOf(p).key === filter)
  }, [products, filter])

  async function afterChange(msg) {
    setModal(null)
    showToast(msg, 'success')
    await load()
  }

  return (
    <div className="page-scroll">
      <h1 className="page-title">
        <Boxes size={22} strokeWidth={2} /> المخزون
      </h1>

      {/* كروت الملخص */}
      <div className="stats-grid">
        <StatCard icon={<Package size={24} />} color="blue" label="عدد المنتجات" value={summary?.total ?? '—'} />
        <StatCard icon={<AlertTriangle size={24} />} color="amber" label="مخزون منخفض" value={summary?.lowStock ?? '—'} />
        <StatCard icon={<XCircle size={24} />} color="red" label="منتهي" value={summary?.outOfStock ?? '—'} />
        <StatCard icon={<TrendingUp size={24} />} color="green" label="قيمة المخزون (شراء)" value={summary ? `${fmt(summary.costValue)} ج.م` : '—'} sub={summary ? `ربح متوقع: ${fmt(summary.expectedProfit)}` : ''} />
      </div>

      {/* البحث والفلاتر */}
      <div className="inv-filters">
        <div className="inv-search">
          <Search size={17} className="search-ico" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="بحث بالاسم أو الباركود..." />
        </div>
        <div className="seg">
          {[
            ['all', 'الكل'],
            ['in', 'متوفر'],
            ['low', 'منخفض'],
            ['out', 'منتهي']
          ].map(([k, lbl]) => (
            <button key={k} className={`seg-btn ${filter === k ? 'active' : ''}`} onClick={() => setFilter(k)}>
              {lbl}
            </button>
          ))}
        </div>
        <span className="count-badge">{filtered.length} صنف</span>
      </div>

      {/* الجدول */}
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>الاسم</th>
              <th>الباركود</th>
              <th>السعر</th>
              <th>المخزون الحالي</th>
              <th>الحالة</th>
              <th>إجراءات</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((p) => {
              const st = statusOf(p)
              return (
                <tr key={p.id}>
                  <td style={{ fontWeight: 600 }}>{p.name}</td>
                  <td>{p.barcode || '—'}</td>
                  <td>{fmt(p.sale_price)} ج.م</td>
                  <td>
                    <span className={`qty-pill ${st.cls}`}>{p.quantity}</span>
                  </td>
                  <td>
                    <span className={`status-badge ${st.cls}`}>{st.label}</span>
                  </td>
                  <td className="inv-actions">
                    <button className="btn-mini primary" onClick={() => setModal({ type: 'add', product: p })}>
                      <Plus size={15} /> إضافة
                    </button>
                    <button className="btn-mini" onClick={() => setModal({ type: 'take', product: p })} title="جرد">
                      <ClipboardCheck size={15} />
                    </button>
                    <button className="btn-mini" onClick={() => setModal({ type: 'moves', product: p })} title="حركة الصنف">
                      <History size={15} />
                    </button>
                  </td>
                </tr>
              )
            })}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="empty-row">لا توجد أصناف</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {modal?.type === 'add' && (
        <AddStockModal product={modal.product} onClose={() => setModal(null)} onDone={afterChange} onError={(m) => showToast(m, 'error')} />
      )}
      {modal?.type === 'take' && (
        <StocktakeModal product={modal.product} onClose={() => setModal(null)} onDone={afterChange} onError={(m) => showToast(m, 'error')} />
      )}
      {modal?.type === 'moves' && (
        <MovesModal product={modal.product} onClose={() => setModal(null)} />
      )}

      <Toast toast={toast} />
    </div>
  )
}

function StatCard({ icon, color, label, value, sub }) {
  return (
    <div className="stat-card">
      <div className={`stat-icon ${color}`}>{icon}</div>
      <div className="stat-info">
        <span className="stat-label">{label}</span>
        <span className="stat-value">{value}</span>
        {sub && <span className="stat-trend"><span className="muted">{sub}</span></span>}
      </div>
    </div>
  )
}

function AddStockModal({ product, onClose, onDone, onError }) {
  const [qty, setQty] = useState('')
  const [price, setPrice] = useState(String(product.purchase_price || ''))

  async function submit(e) {
    e.preventDefault()
    if (!(parseFloat(qty) > 0)) return onError('اكتب كمية صحيحة')
    try {
      await window.api.inventory.addStock(product.id, parseFloat(qty), price)
      onDone(`تم توريد ${qty} إلى "${product.name}"`)
    } catch {
      onError('حصل خطأ أثناء التوريد')
    }
  }

  return (
    <Modal open onClose={onClose} width={400}>
      <form className="inv-modal" onSubmit={submit}>
        <div className="invd-head">
          <h3>توريد — {product.name}</h3>
          <button type="button" className="modal-x" onClick={onClose}><X size={18} /></button>
        </div>
        <div className="field">
          <label>الكمية المضافة</label>
          <input autoFocus type="number" step="0.01" value={qty} onChange={(e) => setQty(e.target.value)} placeholder="0" />
        </div>
        <div className="field">
          <label>سعر الشراء (اختياري — للتحديث)</label>
          <input type="number" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} />
        </div>
        <div className="invd-actions">
          <button type="submit" className="btn-primary">تأكيد التوريد</button>
        </div>
      </form>
    </Modal>
  )
}

function StocktakeModal({ product, onClose, onDone, onError }) {
  const [actual, setActual] = useState(String(product.quantity))

  async function submit(e) {
    e.preventDefault()
    const a = parseFloat(actual)
    if (isNaN(a) || a < 0) return onError('اكتب كمية صحيحة')
    try {
      await window.api.inventory.stocktake(product.id, a)
      onDone(`تم ضبط مخزون "${product.name}" على ${a}`)
    } catch {
      onError('حصل خطأ أثناء الجرد')
    }
  }

  const diff = (parseFloat(actual) || 0) - product.quantity

  return (
    <Modal open onClose={onClose} width={400}>
      <form className="inv-modal" onSubmit={submit}>
        <div className="invd-head">
          <h3>جرد — {product.name}</h3>
          <button type="button" className="modal-x" onClick={onClose}><X size={18} /></button>
        </div>
        <div className="field">
          <label>الكمية الحالية بالنظام: {product.quantity}</label>
          <label style={{ marginTop: 8 }}>الكمية الفعلية بعد الجرد</label>
          <input autoFocus type="number" step="0.01" value={actual} onChange={(e) => setActual(e.target.value)} />
        </div>
        {diff !== 0 && (
          <div className={`stk-diff ${diff > 0 ? 'pos' : 'neg'}`}>
            الفرق: {diff > 0 ? '+' : ''}{fmt(diff)}
          </div>
        )}
        <div className="invd-actions">
          <button type="submit" className="btn-primary">تأكيد الجرد</button>
        </div>
      </form>
    </Modal>
  )
}

function MovesModal({ product, onClose }) {
  const [moves, setMoves] = useState(null)
  useEffect(() => {
    window.api.inventory.movements(product.id).then(setMoves)
  }, [product.id])

  return (
    <Modal open onClose={onClose} width={440}>
      <div className="inv-modal">
        <div className="invd-head">
          <h3>حركة — {product.name}</h3>
          <button type="button" className="modal-x" onClick={onClose}><X size={18} /></button>
        </div>
        <div className="moves-list">
          {moves === null && <div className="empty-row">جاري التحميل...</div>}
          {moves && moves.length === 0 && <div className="empty-row">لا توجد حركة بعد</div>}
          {moves && moves.map((m, i) => (
            <div className="move-row" key={i}>
              <span className={`move-reason ${REASON_STYLE[m.reason] || 'neutral'}`}>{m.reason}</span>
              <span className="move-qty">{m.change_qty > 0 ? '+' : ''}{fmt(m.change_qty)}</span>
              <span className="move-date">{new Date(m.created_at + 'Z').toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' })}</span>
            </div>
          ))}
        </div>
      </div>
    </Modal>
  )
}

export default InventoryPage
