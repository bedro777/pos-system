import { useRef, useState } from 'react'

function CashierPage() {
  const [cart, setCart] = useState([])
  const [barcodeInput, setBarcodeInput] = useState('')
  const [message, setMessage] = useState('')
  const inputRef = useRef(null)

  const total = cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0)

  async function handleScan(e) {
    e.preventDefault()
    const code = barcodeInput.trim()
    setBarcodeInput('')
    if (!code) return

    const product = await window.api.products.getByBarcode(code)
    if (!product) {
      setMessage(`❌ لا يوجد صنف بالباركود: ${code}`)
      return
    }
    if (product.quantity <= 0) {
      setMessage(`⚠️ الصنف "${product.name}" غير متوفر بالمخزون`)
      return
    }

    setMessage('')
    setCart((prev) => {
      const existing = prev.find((i) => i.productId === product.id)
      if (existing) {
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

  function changeQty(productId, delta) {
    setCart((prev) =>
      prev
        .map((i) =>
          i.productId === productId ? { ...i, quantity: Math.max(0, i.quantity + delta) } : i
        )
        .filter((i) => i.quantity > 0)
    )
  }

  function removeItem(productId) {
    setCart((prev) => prev.filter((i) => i.productId !== productId))
  }

  async function handleCheckout() {
    if (cart.length === 0) return
    try {
      await window.api.sales.create(
        cart.map((i) => ({
          productId: i.productId,
          name: i.name,
          unitPrice: i.unitPrice,
          quantity: i.quantity
        }))
      )
      setCart([])
      setMessage('✅ تم إتمام البيع بنجاح')
      inputRef.current?.focus()
    } catch (err) {
      setMessage('❌ حصل خطأ أثناء إتمام البيع')
    }
  }

  return (
    <div className="page cashier-page">
      <div className="cashier-scan">
        <h1 className="page-title">🧾 الكاشير</h1>
        <form onSubmit={handleScan} className="scan-form">
          <input
            ref={inputRef}
            autoFocus
            value={barcodeInput}
            onChange={(e) => setBarcodeInput(e.target.value)}
            placeholder="📷 امسح الباركود هنا..."
            className="scan-input"
          />
        </form>
        {message && <div className="scan-message">{message}</div>}

        <div className="cart-table-wrap">
          <table>
            <thead>
              <tr>
                <th>الصنف</th>
                <th>السعر</th>
                <th>الكمية</th>
                <th>الإجمالي</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {cart.map((item) => (
                <tr key={item.productId}>
                  <td>{item.name}</td>
                  <td>{item.unitPrice.toFixed(2)}</td>
                  <td className="qty-cell">
                    <button onClick={() => changeQty(item.productId, -1)}>−</button>
                    <span>{item.quantity}</span>
                    <button onClick={() => changeQty(item.productId, 1)}>+</button>
                  </td>
                  <td>{(item.unitPrice * item.quantity).toFixed(2)}</td>
                  <td>
                    <button onClick={() => removeItem(item.productId)}>🗑️</button>
                  </td>
                </tr>
              ))}
              {cart.length === 0 && (
                <tr>
                  <td colSpan={5} className="empty-row">
                    امسح باركود صنف عشان يتضاف للفاتورة
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="cashier-summary">
        <div className="total-box">
          <span>الإجمالي</span>
          <strong>{total.toFixed(2)} ج.م</strong>
        </div>
        <button
          className="btn-checkout"
          disabled={cart.length === 0}
          onClick={handleCheckout}
        >
          ✅ إتمام البيع
        </button>
      </div>
    </div>
  )
}

export default CashierPage
