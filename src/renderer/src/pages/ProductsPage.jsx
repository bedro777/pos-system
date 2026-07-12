import { useEffect, useState } from 'react'
import { Package, Pencil, Trash2 } from 'lucide-react'
import { fmt } from '../utils/format'
import { useToast } from '../hooks/useToast'
import Toast from '../components/Toast'
import ConfirmDialog from '../components/ConfirmDialog'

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
  const [confirmDelete, setConfirmDelete] = useState(null)
  const { toast, showToast } = useToast()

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
        showToast('تم حفظ التعديل بنجاح', 'success')
      } else {
        await window.api.products.create(payload)
        showToast('تمت إضافة الصنف بنجاح', 'success')
      }
      setForm(emptyForm)
      await loadProducts(search)
    } catch (err) {
      setError('حصل خطأ: تأكد إن الباركود مش مستخدم من قبل')
    }
  }

  async function doDelete() {
    if (!confirmDelete) return
    await window.api.products.delete(confirmDelete.id)
    setConfirmDelete(null)
    showToast('تم حذف الصنف', 'success')
    await loadProducts(search)
  }

  return (
    <div className="page">
      <h1 className="page-title">
        <Package size={22} strokeWidth={2} /> إدارة الأصناف والمخزون
      </h1>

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
          placeholder="بحث بالاسم أو الباركود..."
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
                <td>{fmt(p.purchase_price)}</td>
                <td>{fmt(p.sale_price)}</td>
                <td>
                  {p.quantity} {p.quantity <= p.low_stock_threshold && '⚠️'}
                </td>
                <td>{p.unit}</td>
                <td className="row-actions">
                  <button className="act-edit" onClick={() => editProduct(p)}>
                    <Pencil size={16} strokeWidth={1.9} />
                  </button>
                  <button className="act-del" onClick={() => setConfirmDelete(p)}>
                    <Trash2 size={16} strokeWidth={1.9} />
                  </button>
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

      <ConfirmDialog
        open={!!confirmDelete}
        danger
        title="تأكيد حذف الصنف"
        message={confirmDelete ? `هل أنت متأكد من حذف "${confirmDelete.name}"؟ لا يمكن التراجع.` : ''}
        confirmText="حذف"
        onConfirm={doDelete}
        onCancel={() => setConfirmDelete(null)}
      />
      <Toast toast={toast} />
    </div>
  )
}

export default ProductsPage
