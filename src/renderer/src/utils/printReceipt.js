import { fmt } from './format'

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))
}

// تفاصيل الدفع في الإيصال حسب النوع
function paymentHtml(data) {
  const row = (label, val) =>
    `<div class="rc-item-row"><span>${esc(label)}</span><span>${fmt(val)} ج.م</span></div>`
  const line = (t) => `<div class="rc-line">${esc(t)}</div>`
  const paid = data.paid_amount == null ? data.total : data.paid_amount

  // آجل: كلي أو جزئي مع المدفوع والمتبقي
  if (data.payment_type === 'credit') {
    const remaining = data.total - (data.returned_amount || 0) - paid
    let s = line(`آجل (${paid > 0 ? 'جزئي' : 'كلي'})`)
    if (data.customer_name) s += line(`العميل: ${data.customer_name}`)
    if (paid > 0) s += row('المدفوع', paid)
    s += row('المتبقي على العميل', remaining)
    return s
  }

  // مقسّم: نوضّح كل طريقة
  if (data.payment_method === 'مقسّم' && data.payments && data.payments.length) {
    return line('الدفع: مقسّم') + data.payments.map((p) => row(p.method, p.amount)).join('')
  }

  // نقدي / فودافون كاش
  return line(`الدفع: ${data.payment_method}`)
}

// طباعة إيصال حراري (اسم المحل، رقم الفاتورة، الأصناف، الإجمالي، الدفع، شكرًا)
export function printReceipt(data) {
  const raw = data.created_at || ''
  const date = new Date(raw.includes('T') ? raw : raw + 'Z')
  const dateStr = isNaN(date.getTime())
    ? ''
    : date.toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' })

  const itemsHtml = (data.items || [])
    .map((it) => {
      const qtyText = it.is_weight
        ? `${fmt(it.unit_price)}/كيلو × ${Math.round(it.quantity * 1000)} جم`
        : `${fmt(it.unit_price)} × ${it.quantity}`
      return `
      <div class="rc-item">
        <div class="rc-item-name">${esc(it.product_name)}</div>
        <div class="rc-item-row"><span>${qtyText}</span><span>${fmt(it.line_total)}</span></div>
      </div>`
    })
    .join('')

  const html = `
    <div class="rc-store">${esc(data.storeName || 'كاشير مصر')}</div>
    <div class="rc-line">فاتورة رقم: ${esc(data.day_seq)}</div>
    <div class="rc-line">${dateStr}</div>
    <div class="rc-sep"></div>
    ${itemsHtml}
    <div class="rc-sep"></div>
    <div class="rc-total"><span>الإجمالي</span><span>${fmt(data.total)} ج.م</span></div>
    <div class="rc-sep"></div>
    ${paymentHtml(data)}
    <div class="rc-sep"></div>
    <div class="rc-thanks">شكرًا لزيارتكم 🙏</div>
  `

  let el = document.getElementById('print-receipt-root')
  if (!el) {
    el = document.createElement('div')
    el.id = 'print-receipt-root'
    el.className = 'print-receipt'
    document.body.appendChild(el)
  }
  el.innerHTML = html
  doPrint()
}

// طباعة صامتة (على الطابعة الافتراضية) لو المستخدم مفعّلها، وإلا نافذة الطباعة العادية
export function doPrint() {
  if (localStorage.getItem('pos_silent_print') === '1' && window.api.print) {
    setTimeout(() => window.api.print.silent(), 60)
  } else {
    window.print()
  }
}
