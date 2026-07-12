import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Search,
  ScanLine,
  Package,
  X,
  Minus,
  Plus,
  Wallet,
  Pause,
  Trash2,
  Scale,
  Bookmark,
  RotateCcw
} from 'lucide-react'
import { useToast } from '../hooks/useToast'
import Toast from '../components/Toast'
import Modal from '../components/Modal'
import PaymentModal from '../components/PaymentModal'
import { fmt } from '../utils/format'
import { printReceipt } from '../utils/printReceipt'

// الفواتير المعلّقة بتتخزن في المتصفح (تفضل موجودة حتى بعد إعادة التشغيل)
const HELD_KEY = 'pos_held_carts'
const loadHeld = () => {
  try {
    return JSON.parse(localStorage.getItem(HELD_KEY) || '[]')
  } catch {
    return []
  }
}

function CashierPage() {
  const [products, setProducts] = useState([])
  const [search, setSearch] = useState('')
  const [cart, setCart] = useState([])
  const [payOpen, setPayOpen] = useState(false)
  const [weightProduct, setWeightProduct] = useState(null)
  const [storeName, setStoreName] = useState('كاشير مصر')
  const [heldCarts, setHeldCarts] = useState(loadHeld)
  const [holdOpen, setHoldOpen] = useState(false)
  const [heldListOpen, setHeldListOpen] = useState(false)
  const { toast, showToast } = useToast()
  const searchRef = useRef(null)

  function persistHeld(list) {
    setHeldCarts(list)
    localStorage.setItem(HELD_KEY, JSON.stringify(list))
  }

  // تعليق الفاتورة الحالية
  function doHold(label) {
    if (cart.length === 0) return
    const entry = {
      id: Date.now(),
      label: (label || '').trim(),
      cart,
      total,
      count,
      time: new Date().toISOString()
    }
    persistHeld([entry, ...heldCarts])
    setCart([])
    setHoldOpen(false)
    showToast('تم تعليق الفاتورة', 'info')
    searchRef.current?.focus()
  }

  // استرجاع فاتورة معلّقة
  function resumeHeld(entry) {
    if (cart.length > 0) {
      showToast('علّق أو خلّص الفاتورة الحالية الأول', 'error')
      return
    }
    setCart(entry.cart)
    persistHeld(heldCarts.filter((h) => h.id !== entry.id))
    setHeldListOpen(false)
    showToast('تم استرجاع الفاتورة', 'success')
    searchRef.current?.focus()
  }

  function deleteHeld(id) {
    persistHeld(heldCarts.filter((h) => h.id !== id))
  }

  async function loadProducts() {
    const rows = await window.api.products.list('')
    setProducts(rows)
  }

  useEffect(() => {
    loadProducts()
    window.api.settings.get().then((s) => setStoreName(s.store_name))
    searchRef.current?.focus()
  }, [])

  // اختصارات الكيبورد: F2 = دفع، Esc = مسح البحث ثم الفاتورة
  useEffect(() => {
    function onKey(e) {
      if (e.key === 'F2') {
        e.preventDefault()
        handleCheckout()
      } else if (e.key === 'Escape') {
        if (search) setSearch('')
        else if (cart.length) setCart([])
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cart, search])

  // نتائج البحث بالاسم/الباركود (تظهر في قائمة منسدلة)
  const results = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return []
    return products
      .filter((p) => p.name.toLowerCase().includes(q) || (p.barcode && p.barcode.includes(q)))
      .slice(0, 6)
  }, [search, products])

  function addToCart(product) {
    const unlimited = !!product.is_unlimited
    if (!unlimited && product.quantity <= 0) {
      showToast(`الصنف "${product.name}" غير متوفر بالمخزون`, 'error')
      return
    }
    setCart((prev) => {
      const existing = prev.find((i) => i.productId === product.id)
      if (existing) {
        if (!unlimited && existing.quantity >= product.quantity) {
          showToast(`الكمية المتاحة من "${product.name}" هي ${product.quantity} فقط`, 'error')
          return prev
        }
        return prev.map((i) =>
          i.productId === product.id ? { ...i, quantity: i.quantity + 1 } : i
        )
      }
      // أحدث منتج يتحط فوق
      return [
        {
          productId: product.id,
          name: product.name,
          unitPrice: product.sale_price,
          quantity: 1,
          maxQuantity: unlimited ? Infinity : product.quantity,
          isWeight: false
        },
        ...prev
      ]
    })
  }

  // منتج بالوزن: بيتحدد وزنه من نافذة
  function confirmWeight(weightStr) {
    const product = weightProduct
    const w = parseFloat(weightStr)
    setWeightProduct(null)
    if (!product || !(w > 0)) return
    const unlimited = !!product.is_unlimited
    if (!unlimited && w > product.quantity) {
      showToast(`المتاح من "${product.name}" هو ${product.quantity} كيلو فقط`, 'error')
      return
    }
    setCart((prev) => {
      const existing = prev.find((i) => i.productId === product.id)
      if (existing) {
        return prev.map((i) => (i.productId === product.id ? { ...i, quantity: w } : i))
      }
      return [
        {
          productId: product.id,
          name: product.name,
          unitPrice: product.sale_price,
          quantity: w,
          maxQuantity: unlimited ? Infinity : product.quantity,
          isWeight: true
        },
        ...prev
      ]
    })
  }

  // تعديل الوزن من الفاتورة بالجرام (بيتخزن داخليًا بالكيلو)
  function setWeightGrams(productId, gramsStr) {
    const g = parseFloat(gramsStr)
    const kg = isNaN(g) ? 0 : g / 1000
    setCart((prev) =>
      prev.map((i) => {
        if (i.productId !== productId) return i
        if (kg > i.maxQuantity) {
          showToast(`المتاح ${Math.round(i.maxQuantity * 1000)} جرام فقط`, 'error')
          return i
        }
        return { ...i, quantity: kg }
      })
    )
  }

  function pickProduct(product) {
    if (product.sold_by_weight) {
      setWeightProduct(product)
    } else {
      addToCart(product)
    }
    setSearch('')
    searchRef.current?.focus()
  }

  // Enter: باركود مطابق أو أول نتيجة
  function handleSubmit(e) {
    e.preventDefault()
    const code = search.trim()
    if (!code) return
    const exact = products.find((p) => p.barcode === code)
    if (exact) return pickProduct(exact)
    if (results.length > 0) return pickProduct(results[0])
    showToast('مفيش منتج بالباركود أو الاسم ده', 'error')
  }

  function changeQty(productId, delta) {
    setCart((prev) =>
      prev
        .map((i) => {
          if (i.productId !== productId) return i
          const next = i.quantity + delta
          if (next > i.maxQuantity) {
            showToast(`الكمية المتاحة ${i.maxQuantity} فقط`, 'error')
            return i
          }
          return { ...i, quantity: Math.max(0, next) }
        })
        .filter((i) => i.quantity > 0)
    )
  }

  function removeItem(productId) {
    setCart((prev) => prev.filter((i) => i.productId !== productId))
  }

  const total = cart.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0)
  const count = cart.reduce((sum, i) => sum + i.quantity, 0)

  function handleCheckout() {
    if (cart.length === 0) return
    setPayOpen(true)
  }

  async function finishSale(payment) {
    try {
      const res = await window.api.sales.create(
        cart
          .filter((i) => i.quantity > 0)
          .map((i) => ({
            productId: i.productId,
            name: i.name,
            unitPrice: i.unitPrice,
            quantity: i.quantity,
            isWeight: i.isWeight
          })),
        payment
      )
      setPayOpen(false)
      setCart([])
      showToast(`تم البيع بنجاح — فاتورة #${res.daySeq} (${payment.method})`, 'success')
      // طباعة الإيصال تلقائيًا
      const details = await window.api.invoices.details(res.saleId)
      if (details) printReceipt({ ...details, storeName })
      await loadProducts()
      searchRef.current?.focus()
    } catch (err) {
      showToast('حصل خطأ أثناء إتمام البيع', 'error')
    }
  }

  return (
    <div className="cashier">
      {/* ===== المنطقة الرئيسية: بحث + جدول ===== */}
      <div className="cashier-main">
        <form onSubmit={handleSubmit} className="cashier-search">
          <Search className="search-ico" size={18} />
          <input
            ref={searchRef}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="امسح الباركود أو ابحث بالاسم..."
          />
          {results.length > 0 && (
            <div className="search-dropdown">
              {results.map((p) => (
                <button type="button" key={p.id} className="dropdown-item" onClick={() => pickProduct(p)}>
                  <span className="di-icon">
                    <Package size={17} strokeWidth={1.9} />
                  </span>
                  <span className="di-name">{p.name}</span>
                  <span className={`di-stock ${!p.is_unlimited && !p.sold_by_weight && p.quantity <= 0 ? 'out' : ''}`}>
                    {p.sold_by_weight
                      ? 'بالوزن'
                      : p.is_unlimited
                        ? 'غير محدود'
                        : p.quantity > 0
                          ? `متوفر: ${p.quantity}`
                          : 'نفد'}
                  </span>
                  <span className="di-price">{fmt(p.sale_price)} ج.م</span>
                </button>
              ))}
            </div>
          )}
        </form>

        {heldCarts.length > 0 && (
          <button className="held-bar" onClick={() => setHeldListOpen(true)}>
            <Bookmark size={16} /> فواتير معلّقة
            <span className="held-count">{heldCarts.length}</span>
          </button>
        )}

        <div className="invoice-table-wrap">
          <table className="invoice-table">
            <thead>
              <tr>
                <th className="col-name">المنتج</th>
                <th className="col-price">السعر</th>
                <th className="col-qty">الكمية</th>
                <th className="col-total">الإجمالي</th>
                <th className="col-del"></th>
              </tr>
            </thead>
            <tbody>
              {cart.map((item) => (
                <tr key={item.productId}>
                  <td className="col-name">
                    <div className="ti-cell">
                      <span className="ti-icon">
                        <Package size={16} strokeWidth={1.9} />
                      </span>
                      {item.name}
                    </div>
                  </td>
                  <td className="col-price">{fmt(item.unitPrice)}</td>
                  <td className="col-qty">
                    {item.isWeight ? (
                      <div className="weight-input">
                        <input
                          type="number"
                          step="50"
                          min="0"
                          value={Math.round(item.quantity * 1000)}
                          onChange={(e) => setWeightGrams(item.productId, e.target.value)}
                        />
                        <span>جرام</span>
                      </div>
                    ) : (
                      <div className="qty-stepper">
                        <button onClick={() => changeQty(item.productId, -1)}>
                          <Minus size={15} strokeWidth={2.5} />
                        </button>
                        <span>{item.quantity}</span>
                        <button onClick={() => changeQty(item.productId, 1)}>
                          <Plus size={15} strokeWidth={2.5} />
                        </button>
                      </div>
                    )}
                  </td>
                  <td className="col-total">{fmt(item.unitPrice * item.quantity)}</td>
                  <td className="col-del">
                    <button className="ii-remove" onClick={() => removeItem(item.productId)}>
                      <X size={13} strokeWidth={2.5} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {cart.length === 0 && (
            <div className="invoice-empty">
              <div className="ie-icon">
                <ScanLine size={30} strokeWidth={1.7} />
              </div>
              <p>ابدأ بمسح باركود أو البحث عن منتج</p>
              <small>المنتجات هتتضاف للجدول واحد ورا التاني</small>
            </div>
          )}
        </div>
      </div>

      {/* ===== كارت الدفع الجانبي ===== */}
      <div className="checkout-card">
        <div className="checkout-head">
          <span>الفاتورة الحالية</span>
          <span className="invoice-count">{count}</span>
        </div>
        <div className="checkout-total">
          <span>الإجمالي</span>
          <strong>{fmt(total)}</strong>
          <small>جنيه مصري</small>
        </div>
        <div className="checkout-actions">
          <button className="btn-pay" disabled={cart.length === 0} onClick={handleCheckout}>
            <Wallet size={18} strokeWidth={2} /> الدفع (F2)
          </button>
          <div className="checkout-sub">
            <button
              className="btn-hold"
              disabled={cart.length === 0}
              onClick={() => setHoldOpen(true)}
            >
              <Pause size={15} strokeWidth={2} /> تعليق
            </button>
            <button className="btn-clear" disabled={cart.length === 0} onClick={() => setCart([])}>
              <Trash2 size={15} strokeWidth={2} /> مسح
            </button>
          </div>
        </div>
      </div>

      {weightProduct && (
        <WeightModal
          product={weightProduct}
          onConfirm={confirmWeight}
          onClose={() => setWeightProduct(null)}
        />
      )}

      {holdOpen && <HoldModal onConfirm={doHold} onClose={() => setHoldOpen(false)} />}

      {heldListOpen && (
        <HeldListModal
          held={heldCarts}
          onResume={resumeHeld}
          onDelete={deleteHeld}
          onClose={() => setHeldListOpen(false)}
        />
      )}

      <PaymentModal
        open={payOpen}
        total={total}
        onConfirm={finishSale}
        onClose={() => setPayOpen(false)}
      />
      <Toast toast={toast} />
    </div>
  )
}

// نافذة إدخال الوزن (جرام/كيلو) للمنتجات اللي بالوزن
function WeightModal({ product, onConfirm, onClose }) {
  const [value, setValue] = useState('')
  const [unit, setUnit] = useState('g') // 'g' جرام | 'kg' كيلو
  const kg = unit === 'g' ? (parseFloat(value) || 0) / 1000 : parseFloat(value) || 0
  const total = kg * product.sale_price

  const quick = [
    ['250 جم', 250],
    ['500 جم', 500],
    ['750 جم', 750],
    ['1 كيلو', 1000]
  ]

  return (
    <Modal open onClose={onClose} width={400}>
      <form className="inv-modal" onSubmit={(e) => { e.preventDefault(); onConfirm(kg) }}>
        <div className="invd-head">
          <h3><Scale size={18} /> {product.name}</h3>
          <button type="button" className="modal-x" onClick={onClose}><X size={18} /></button>
        </div>
        <div className="weight-price">سعر الكيلو: {fmt(product.sale_price)} ج.م</div>

        <div className="field">
          <label>الوزن</label>
          <div className="weight-entry">
            <input
              autoFocus
              type="number"
              step={unit === 'g' ? '50' : '0.1'}
              min="0"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="0"
            />
            <div className="unit-toggle">
              <button type="button" className={unit === 'g' ? 'active' : ''} onClick={() => setUnit('g')}>جرام</button>
              <button type="button" className={unit === 'kg' ? 'active' : ''} onClick={() => setUnit('kg')}>كيلو</button>
            </div>
          </div>
        </div>

        <div className="quick-weights">
          {quick.map(([lbl, g]) => (
            <button type="button" key={g} onClick={() => { setUnit('g'); setValue(String(g)) }}>{lbl}</button>
          ))}
        </div>

        <div className="weight-total">الإجمالي: <strong>{fmt(total)} ج.م</strong></div>
        <div className="invd-actions">
          <button type="submit" className="btn-primary">إضافة للفاتورة</button>
        </div>
      </form>
    </Modal>
  )
}

// نافذة تعليق: اسم/ملاحظة اختيارية للفاتورة
function HoldModal({ onConfirm, onClose }) {
  const [label, setLabel] = useState('')
  return (
    <Modal open onClose={onClose} width={380}>
      <form className="inv-modal" onSubmit={(e) => { e.preventDefault(); onConfirm(label) }}>
        <div className="invd-head">
          <h3><Bookmark size={18} /> تعليق الفاتورة</h3>
          <button type="button" className="modal-x" onClick={onClose}><X size={18} /></button>
        </div>
        <div className="field">
          <label>اسم أو ملاحظة (اختياري)</label>
          <input autoFocus value={label} onChange={(e) => setLabel(e.target.value)} placeholder="مثال: عميل الجاكيت الأزرق" />
        </div>
        <div className="invd-actions">
          <button type="submit" className="btn-primary">تعليق</button>
        </div>
      </form>
    </Modal>
  )
}

// نافذة الفواتير المعلّقة
function HeldListModal({ held, onResume, onDelete, onClose }) {
  const t = (iso) => new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
  return (
    <Modal open onClose={onClose} width={460}>
      <div className="inv-modal">
        <div className="invd-head">
          <h3><Bookmark size={18} /> الفواتير المعلّقة ({held.length})</h3>
          <button type="button" className="modal-x" onClick={onClose}><X size={18} /></button>
        </div>
        <div className="held-list">
          {held.map((h) => (
            <div className="held-row" key={h.id}>
              <div className="held-info">
                <b>{h.label || `فاتورة ${t(h.time)}`}</b>
                <small>{h.count} صنف • {fmt(h.total)} ج.م • {t(h.time)}</small>
              </div>
              <div className="held-actions">
                <button className="btn-mini primary" onClick={() => onResume(h)}>
                  <RotateCcw size={15} /> استرجاع
                </button>
                <button className="btn-mini" onClick={() => onDelete(h.id)}>
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </Modal>
  )
}

export default CashierPage
