import { fmt } from './format'
import { doPrint } from './printReceipt'

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))
}

// طباعة تقرير تقفيل اليوم (Z-Report)
export function printDayReport({ storeName, summary, paymentMethods }) {
  const now = new Date().toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' })

  const row = (label, value, strong) =>
    `<div class="rc-total" style="${strong ? 'font-weight:800' : 'font-weight:400;font-size:12px'}"><span>${esc(label)}</span><span>${fmt(value)} ج.م</span></div>`

  const methods = (paymentMethods || [])
    .map((m) => `<div class="rc-item-row"><span>${esc(m.label)}</span><span>${fmt(m.value)} ج.م</span></div>`)
    .join('')

  const html = `
    <div class="rc-store">${esc(storeName || 'كاشير مصر')}</div>
    <div class="rc-line">تقفيل إيراد اليوم</div>
    <div class="rc-line">${now}</div>
    <div class="rc-sep"></div>
    <div class="rc-item-row"><span>عدد الفواتير</span><span>${summary.transactions}</span></div>
    ${row('إجمالي المبيعات', summary.totalSales)}
    <div class="rc-sep"></div>
    ${row('كاش (نقدي)', summary.cash)}
    ${row('محفظة إلكترونية', summary.wallet)}
    ${row('آجل جديد', summary.creditNew)}
    ${row('سداد ديون', summary.debtPayments)}
    <div class="rc-sep"></div>
    ${row('صافي الكاش في الدرج', summary.cashDrawer, true)}
    ${methods ? `<div class="rc-sep"></div><div class="rc-line">طرق الدفع (الكل)</div>${methods}` : ''}
    <div class="rc-sep"></div>
    <div class="rc-thanks">— نهاية التقرير —</div>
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
