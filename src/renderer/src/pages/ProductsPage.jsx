import { useEffect, useState } from 'react'
import { Package, Pencil, Trash2, Plus, Scale, Infinity as InfinityIcon, X } from 'lucide-react'
import { fmt } from '../utils/format'
import { useToast } from '../hooks/useToast'
import Toast from '../components/Toast'
import Modal from '../components/Modal'
import ConfirmDialog from '../components/ConfirmDialog'

const emptyForm = {
  id: null,
  barcode: '',
  name: '',
  salePrice: '',
  quantity: '',
  lowStockThreshold: '5',
  soldByWeight: false
}

function ProductsPage() {
  const [products, setProducts] = useState([])
  const [search, setSearch] = useState('')
  const [form, setForm] = useState(null) // null = مقفول، وإلا بيانات الفورم
  const [error, setError] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(null)
  const { toast, showToast } = useToast()

  async function loadProducts(q = '') {
    setProducts(await window.api.products.list(q))
  }

  useEffect(() => {
    const t = setTimeout(() => loadProducts(search), 250)
    return () => clearTimeout(t)
  }, [search])

  function openAdd() {
    setError('')
    setForm({ ...emptyForm })
  }

  function editProduct(p) {
    setError('')
    setForm({
      id: p.id,
      barcode: p.barcode || '',
      name: p.name,
      salePrice: String(p.sale_price),
      quantity: p.is_unlimited ? '' : String(p.quantity),
      lowStockThreshold: String(p.low_stock_threshold),
      soldByWeight: !!p.sold_by_weight
    })
  }

  function set(field, value) {
    setForm((f) => ({ ...f, [field]: value }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    if (!form.name.trim()) return setError('اسم المنتج مطلوب')

    const qtyEmpty = String(form.quantity).trim() === ''
    const payload = {
      barcode: form.barcode.trim() || null,
      name: form.name.trim(),
      salePrice: parseFloat(form.salePrice) || 0,
      quantity: qtyEmpty ? 0 : parseFloat(form.quantity) || 0,
      lowStockThreshold: parseFloat(form.lowStockThreshold) || 0,
      soldByWeight: form.soldByWeight,
      isUnlimited: qtyEmpty // الكمية الفاضية = غير محدود
    }

    try {
      if (form.id) {
        await window.api.products.update(form.id, payload)
        showToast('تم حفظ التعديل', 'success')
      } else {
        await window.api.products.create(payload)
        showToast('تمت إضافة المنتج', 'success')
      }
      setForm(null)
      await loadProducts(search)
    } catch {
      setError('حصل خطأ: تأكد إن الباركود مش مستخدم من قبل')
    }
  }

  async function doDelete() {
    if (!confirmDelete) return
    await window.api.products.delete(confirmDelete.id)
    setConfirmDelete(null)
    showToast('تم حذف المنتج', 'success')
    await loadProducts(search)
  }

  return (
    <div className="page-scroll">
      <div className="page-head">
        <h1 className="page-title">
          <Package size={22} strokeWidth={2} /> المنتجات
        </h1>
        <button className="btn-primary" onClick={openAdd}>
          <Plus size={17} /> إضافة منتج
        </button>
      </div>

      <div className="inv-filters">
        <div className="inv-search">
          <input
            placeholder="بحث بالاسم أو الباركود..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <span className="count-badge">{products.length} منتج</span>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>الاسم</th>
              <th>الباركود</th>
              <th>السعر</th>
              <th>الكمية</th>
              <th>النوع</th>
              <th>إجراءات</th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => {
              const low = !p.is_unlimited && p.quantity <= p.low_stock_threshold
              return (
                <tr key={p.id} className={low ? 'row-low-stock' : ''}>
                  <td style={{ fontWeight: 600 }}>{p.name}</td>
                  <td>{p.barcode || '—'}</td>
                  <td>
                    {fmt(p.sale_price)} ج.م{p.sold_by_weight && <span className="unit-hint"> / كيلو</span>}
                  </td>
                  <td>
                    {p.is_unlimited ? (
                      <span className="qty-pill unlimited"><InfinityIcon size={14} /> غير محدود</span>
                    ) : (
                      <span className={`qty-pill ${low ? 'warn' : ''}`}>{p.quantity}</span>
                    )}
                  </td>
                  <td>
                    {p.sold_by_weight ? (
                      <span className="type-badge weight"><Scale size={13} /> بالوزن</span>
                    ) : (
                      <span className="type-badge">بالقطعة</span>
                    )}
                  </td>
                  <td className="row-actions">
                    <button className="act-edit" onClick={() => editProduct(p)}>
                      <Pencil size={16} strokeWidth={1.9} />
                    </button>
                    <button className="act-del" onClick={() => setConfirmDelete(p)}>
                      <Trash2 size={16} strokeWidth={1.9} />
                    </button>
                  </td>
                </tr>
              )
            })}
            {products.length === 0 && (
              <tr>
                <td colSpan={6} className="empty-row">لا يوجد منتجات — اضغط «إضافة منتج»</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* نافذة إضافة/تعديل منتج */}
      {form && (
        <Modal open onClose={() => setForm(null)} width={440}>
          <form className="inv-modal" onSubmit={handleSubmit}>
            <div className="invd-head">
              <h3>{form.id ? 'تعديل منتج' : 'إضافة منتج جديد'}</h3>
              <button type="button" className="modal-x" onClick={() => setForm(null)}>
                <X size={18} />
              </button>
            </div>

            <div className="field">
              <label>اسم المنتج *</label>
              <input autoFocus value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="مثال: جبنة رومي" />
            </div>

            <div className="field">
              <label>الباركود (اختياري)</label>
              <input value={form.barcode} onChange={(e) => set('barcode', e.target.value)} placeholder="امسح الباركود أو اكتبه" />
            </div>

            <label className="toggle-row">
              <input type="checkbox" checked={form.soldByWeight} onChange={(e) => set('soldByWeight', e.target.checked)} />
              <span><Scale size={15} /> يُباع بالوزن (بالكيلو)</span>
            </label>

            <div className="form-row">
              <div className="field grow">
                <label>{form.soldByWeight ? 'سعر الكيلو' : 'سعر البيع'} *</label>
                <input type="number" step="0.01" value={form.salePrice} onChange={(e) => set('salePrice', e.target.value)} placeholder="0.00" />
              </div>
              <div className="field grow">
                <label>الكمية {form.soldByWeight ? '(كيلو)' : ''}</label>
                <input type="number" step="0.01" value={form.quantity} onChange={(e) => set('quantity', e.target.value)} placeholder="فاضي = غير محدود ∞" />
              </div>
            </div>

            <div className="field">
              <label>حد التنبيه (مخزون منخفض)</label>
              <input type="number" step="0.01" value={form.lowStockThreshold} onChange={(e) => set('lowStockThreshold', e.target.value)} />
            </div>

            {error && <div className="form-error">{error}</div>}

            <div className="invd-actions">
              <button type="submit" className="btn-primary">{form.id ? 'حفظ' : 'إضافة'}</button>
              <button type="button" className="btn-secondary" onClick={() => setForm(null)}>إلغاء</button>
            </div>
          </form>
        </Modal>
      )}

      <ConfirmDialog
        open={!!confirmDelete}
        danger
        title="تأكيد حذف المنتج"
        message={confirmDelete ? `هل أنت متأكد من حذف "${confirmDelete.name}"؟` : ''}
        confirmText="حذف"
        onConfirm={doDelete}
        onCancel={() => setConfirmDelete(null)}
      />
      <Toast toast={toast} />
    </div>
  )
}

export default ProductsPage
