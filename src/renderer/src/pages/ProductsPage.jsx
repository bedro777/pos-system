import { useEffect, useState } from 'react'

const emptyForm = {
  id: null,
  barcode: '',
  name: '',
  purchasePrice: '',
  salePrice: '',
  quantity: '',
  unit: 'قطعة',
  lowStockThreshold: '5'
}

function ProductsPage() {
  const [products, setProducts] = useState([])
  const [search, setSearch] = useState('')
  const [form, setForm] = useState(emptyForm)
  const [error, setError] = useState('')

  async function loadProducts(q = '') {
    const rows = await window.api.products.list(q)
    setProducts(rows)
  }

  useEffect(() => {
    loadProducts()
  }, [])

  useEffect(() => {
    const t = setTimeout(() => loadProducts(search), 250)
    return () => clearTimeout(t)
  }, [search])

  function updateField(field, value) {
    setForm((f) => ({ ...f, [field]: value }))
  }

  function editProduct(p) {
    setForm({
      id: p.id,
      barcode: p.barcode || '',
      name: p.name,
      purchasePrice: String(p.purchase_price),
      salePrice: String(p.sale_price),
      quantity: String(p.quantity),
      unit: p.unit,
      lowStockThreshold: String(p.low_stock_threshold)
    })
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    if (!form.name.trim()) {
      setError('اسم الصنف مطلوب')
      return
    }

    const payload = {
      barcode: form.barcode.trim() || null,
      name: form.name.trim(),
      purchasePrice: parseFloat(form.purchasePrice) || 0,
      salePrice: parseFloat(form.salePrice) || 0,
      quantity: parseFloat(form.quantity) || 0,
      unit: form.unit.trim() || 'قطعة',
      lowStockThreshold: parseFloat(form.lowStockThreshold) || 0
    }

    try {
      if (form.id) {
        await window.api.products.update(form.id, payload)
      } else {
        await window.api.products.create(payload)
      }
      setForm(emptyForm)
      await loadProducts(search)
    } catch (err) {
      setError('حصل خطأ: تأكد إن الباركود مش مستخدم من قبل')
    }
  }

  async function handleDelete(id) {
    if (!confirm('هل أنت متأكد من حذف هذا الصنف؟')) return
    await window.api.products.delete(id)
    await loadProducts(search)
  }

  return (
    <div className="page">
      <h1 className="page-title">📦 إدارة الأصناف والمخزون</h1>

      <form className="product-form" onSubmit={handleSubmit}>
        <div className="form-row">
          <div className="field">
            <label>الباركود</label>
            <input
              autoFocus
              value={form.barcode}
              onChange={(e) => updateField('barcode', e.target.value)}
              placeholder="امسح الباركود أو اكتبه"
            />
          </div>
          <div className="field grow">
            <label>اسم الصنف *</label>
            <input
              value={form.name}
              onChange={(e) => updateField('name', e.target.value)}
              placeholder="مثال: عصير برتقال 1 لتر"
            />
          </div>
        </div>

        <div className="form-row">
          <div className="field">
            <label>سعر الشراء</label>
            <input
              type="number"
              step="0.01"
              value={form.purchasePrice}
              onChange={(e) => updateField('purchasePrice', e.target.value)}
            />
          </div>
          <div className="field">
            <label>سعر البيع</label>
            <input
              type="number"
              step="0.01"
              value={form.salePrice}
              onChange={(e) => updateField('salePrice', e.target.value)}
            />
          </div>
          <div className="field">
            <label>الكمية</label>
            <input
              type="number"
              step="0.01"
              value={form.quantity}
              onChange={(e) => updateField('quantity', e.target.value)}
            />
          </div>
          <div className="field">
            <label>الوحدة</label>
            <input value={form.unit} onChange={(e) => updateField('unit', e.target.value)} />
          </div>
          <div className="field">
            <label>حد التنبيه</label>
            <input
              type="number"
              step="0.01"
              value={form.lowStockThreshold}
              onChange={(e) => updateField('lowStockThreshold', e.target.value)}
            />
          </div>
        </div>

        {error && <div className="form-error">{error}</div>}

        <div className="form-actions">
          <button type="submit" className="btn-primary">
            {form.id ? 'حفظ التعديل' : '+ إضافة صنف'}
          </button>
          {form.id && (
            <button type="button" className="btn-secondary" onClick={() => setForm(emptyForm)}>
              إلغاء
            </button>
          )}
        </div>
      </form>

      <div className="search-bar">
        <input
          placeholder="🔍 بحث بالاسم أو الباركود..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <span className="count-badge">{products.length} صنف</span>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>الباركود</th>
              <th>الاسم</th>
              <th>سعر الشراء</th>
              <th>سعر البيع</th>
              <th>الكمية</th>
              <th>الوحدة</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.id} className={p.quantity <= p.low_stock_threshold ? 'row-low-stock' : ''}>
                <td>{p.barcode || '—'}</td>
                <td>{p.name}</td>
                <td>{p.purchase_price.toFixed(2)}</td>
                <td>{p.sale_price.toFixed(2)}</td>
                <td>
                  {p.quantity} {p.quantity <= p.low_stock_threshold && '⚠️'}
                </td>
                <td>{p.unit}</td>
                <td className="row-actions">
                  <button onClick={() => editProduct(p)}>✏️</button>
                  <button onClick={() => handleDelete(p.id)}>🗑️</button>
                </td>
              </tr>
            ))}
            {products.length === 0 && (
              <tr>
                <td colSpan={7} className="empty-row">
                  لا يوجد أصناف بعد — أضف أول صنف من الفورم فوق
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default ProductsPage
