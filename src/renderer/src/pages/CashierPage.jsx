import { useEffect, useMemo, useRef, useState } from 'react'
import { useToast } from '../hooks/useToast'
import Toast from '../components/Toast'

const fmt = (n) => Number(n || 0).toLocaleString('ar-EG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

function CashierPage() {
  const [products, setProducts] = useState([])
  const [search, setSearch] = useState('')
  const [cart, setCart] = useState([])
  const { toast, showToast } = useToast()
  const searchRef = useRef(null)

  async function loadProducts() {
    const rows = await window.api.products.list('')
    setProducts(rows)
  }

  useEffect(() => {
    loadProducts()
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

  // فلترة المنتجات: مفيش نتائج غير لما المستخدم يكتب/يمسح باركود أو اسم
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return []
    return products.filter(
      (p) => p.name.toLowerCase().includes(q) || (p.barcode && p.barcode.includes(q))
    )
  }, [search, products])

  function addToCart(product) {
    if (product.quantity <= 0) {
      showToast(`الصنف "${product.name}" غير متوفر بالمخزون`, 'error')
      return
    }
    setCart((prev) => {
      const existing = prev.find((i) => i.productId === product.id)
      if (existing) {
        if (existing.quantity >= product.quantity) {
          showToast(`الكمية المتاحة من "${product.name}" هي ${product.quantity} فقط`, 'error')
          return prev
        }
        return prev.map((i) =>
          i.productId === product.id ? { ...i, quantity: i.quantity + 1 } : i
        )
      }
      return [
        ...prev,
        {
          productId: product.id,
          name: product.name,
          unitPrice: product.sale_price,
          quantity: 1,
          maxQuantity: product.quantity
        }
      ]
    })
  }

  // البحث/الباركود: لو دوست Enter وفيه باركود مطابق يتضاف على طول
  function handleSubmit(e) {
    e.preventDefault()
    const code = search.trim()
    if (!code) return
    const exact = products.find((p) => p.barcode === code)
    if (exact) {
      addToCart(exact)
      setSearch('')
    } else if (filtered.length === 1) {
      addToCart(filtered[0])
      setSearch('')
    }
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

  async function handleCheckout() {
    if (cart.length === 0) return
    try {
      const res = await window.api.sales.create(
        cart.map((i) => ({
          productId: i.productId,
          name: i.name,
          unitPrice: i.unitPrice,
          quantity: i.quantity
        }))
      )
      setCart([])
      showToast(`✅ تم البيع بنجاح — فاتورة #${res.saleId} بإجمالي ${fmt(res.total)} ج.م`, 'success')
      await loadProducts()
      searchRef.current?.focus()
    } catch (err) {
      showToast('حصل خطأ أثناء إتمام البيع', 'error')
    }
  }

  return (
    <div className="cashier">
      {/* ===== منطقة المنتجات + البحث ===== */}
      <div className="cashier-products">
        <form onSubmit={handleSubmit} className="cashier-search">
          <span className="search-ico">🔍</span>
          <input
            ref={searchRef}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ابحث بالاسم أو الباركود..."
          />
        </form>

        <div className="product-grid">
          {filtered.map((p) => (
            <button
              key={p.id}
              className={`product-card ${p.quantity <= 0 ? 'out' : ''}`}
              onClick={() => addToCart(p)}
              disabled={p.quantity <= 0}
            >
              <div className="pc-emoji">🛒</div>
              <div className="pc-name">{p.name}</div>
              <div className="pc-price">{fmt(p.sale_price)} ج.م</div>
              <div className={`pc-stock ${p.quantity <= p.low_stock_threshold ? 'low' : ''}`}>
                {p.quantity > 0 ? `متوفر: ${p.quantity}` : 'نفد المخزون'}
              </div>
            </button>
          ))}
          {filtered.length === 0 && (
            <div className="grid-empty">
              {search.trim() ? (
                <>
                  <div className="ge-icon">🔎</div>
                  مفيش منتج بالباركود أو الاسم ده
                </>
              ) : (
                <>
                  <div className="ge-icon">📷</div>
                  امسح الباركود أو اكتب اسم المنتج
                  <small>المنتج المطابق هيظهر هنا وتدوس عليه يتضاف للفاتورة</small>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ===== الفاتورة الحالية ===== */}
      <div className="invoice-panel">
        <div className="invoice-header">
          <span>🧾 الفاتورة الحالية</span>
          <span className="invoice-count">{count}</span>
        </div>

        <div className="invoice-body">
          {cart.length === 0 ? (
            <div className="invoice-empty">
              <div className="ie-icon">🛍️</div>
              <p>لا توجد منتجات في الفاتورة</p>
              <small>ابحث أو دوس على منتج لإضافته</small>
            </div>
          ) : (
            cart.map((item) => (
              <div className="invoice-item" key={item.productId}>
                <button className="ii-remove" onClick={() => removeItem(item.productId)}>
                  ✕
                </button>
                <div className="ii-main">
                  <b>{item.name}</b>
                  <small>
                    {fmt(item.unitPrice)} × {item.quantity} ={' '}
                    <span className="ii-line">{fmt(item.unitPrice * item.quantity)} ج.م</span>
                  </small>
                </div>
                <div className="qty-stepper">
                  <button onClick={() => changeQty(item.productId, -1)}>−</button>
                  <span>{item.quantity}</span>
                  <button onClick={() => changeQty(item.productId, 1)}>+</button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="invoice-footer">
          <div className="sub-row">
            <span>المجموع</span>
            <span>{fmt(total)} ج.م</span>
          </div>
          <div className="total-row">
            <span>الإجمالي</span>
            <strong>{fmt(total)} ج.م</strong>
          </div>
          <div className="invoice-actions">
            <button className="btn-pay" disabled={cart.length === 0} onClick={handleCheckout}>
              💵 الدفع
            </button>
            <button
              className="btn-hold"
              disabled={cart.length === 0}
              onClick={() => showToast('ميزة تعليق الفاتورة قريبًا', 'info')}
            >
              ⏸ تعليق
            </button>
            <button className="btn-clear" disabled={cart.length === 0} onClick={() => setCart([])}>
              🗑 مسح
            </button>
          </div>
          <div className="shortcuts-hint">
            <span><kbd>F2</kbd> دفع</span>
            <span><kbd>Esc</kbd> مسح</span>
            <span><kbd>Enter</kbd> إضافة الباركود</span>
          </div>
        </div>
      </div>

      <Toast toast={toast} />
    </div>
  )
}

export default CashierPage
