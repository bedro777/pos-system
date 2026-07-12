import { fmt } from './format'

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))
}

// طباعة إيصال حراري (اسم المحل، رقم الفاتورة، الأصناف، الإجمالي، شكرًا)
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
    <div class="rc-pay">${esc(data.payment_method)}</div>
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
  window.print()
}
