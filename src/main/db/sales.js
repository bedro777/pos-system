import { db } from './index'

/**
 * إتمام عملية بيع: بينشئ فاتورة (برقم يومي متسلسل)، بيسجل الأصناف،
 * وبيخصم المخزون — كله في معاملة واحدة (transaction).
 */
export function createSale(items, payment = {}) {
  if (!items || items.length === 0) {
    throw new Error('لا يوجد أصناف في الفاتورة')
  }

  const total = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0)
  const method = payment.method || 'نقدي'
  const type = payment.type || 'cash'
  const paidAmount = payment.paidAmount != null ? payment.paidAmount : total

  const insertSale = db.prepare(
    `INSERT INTO sales (day_seq, total, payment_method, payment_type, paid_amount, status)
     VALUES (?, ?, ?, ?, ?, 'paid')`
  )
  const insertItem = db.prepare(
    `INSERT INTO sale_items (sale_id, product_id, product_name, unit_price, quantity, line_total)
     VALUES (?, ?, ?, ?, ?, ?)`
  )
  const decStock = db.prepare(
    `UPDATE products SET quantity = quantity - ?, updated_at = datetime('now') WHERE id = ?`
  )
  const logMovement = db.prepare(
    `INSERT INTO stock_movements (product_id, change_qty, reason) VALUES (?, ?, 'بيع')`
  )

  const run = db.transaction((items) => {
    // الرقم اليومي = عدد فواتير النهاردة + 1
    const daySeq =
      db
        .prepare("SELECT COUNT(*) AS c FROM sales WHERE date(created_at) = date('now', 'localtime')")
        .get().c + 1

    const saleInfo = insertSale.run(daySeq, total, method, type, paidAmount)
    const saleId = Number(saleInfo.lastInsertRowid)

    for (const item of items) {
      const lineTotal = item.unitPrice * item.quantity
      insertItem.run(saleId, item.productId, item.name, item.unitPrice, item.quantity, lineTotal)
      decStock.run(item.quantity, item.productId)
      logMovement.run(item.productId, -item.quantity)
    }

    return { saleId, daySeq }
  })

  const { saleId, daySeq } = run(items)
  return { saleId, daySeq, total }
}

// قائمة الفواتير مع فلترة بالرقم والتاريخ
export function getInvoices({ search = '', from = null, to = null } = {}) {
  const conds = []
  const args = []
  if (from) {
    conds.push('date(created_at) >= date(?)')
    args.push(from)
  }
  if (to) {
    conds.push('date(created_at) <= date(?)')
    args.push(to)
  }
  if (search && String(search).trim()) {
    conds.push('CAST(day_seq AS TEXT) LIKE ?')
    args.push(`%${String(search).trim()}%`)
  }
  const where = conds.length ? 'WHERE ' + conds.join(' AND ') : ''
  return db
    .prepare(
      `SELECT id, day_seq, total, payment_method, payment_type, status, created_at
       FROM sales ${where}
       ORDER BY created_at DESC, id DESC
       LIMIT 500`
    )
    .all(...args)
}

// تفاصيل فاتورة واحدة مع أصنافها
export function getInvoiceDetails(id) {
  const sale = db.prepare('SELECT * FROM sales WHERE id = ?').get(id)
  if (!sale) return null
  const items = db.prepare('SELECT * FROM sale_items WHERE sale_id = ?').all(id)
  return { ...sale, items }
}

export function getDailySales(date) {
  return db
    .prepare(`SELECT * FROM sales WHERE date(created_at) = date(?) ORDER BY created_at DESC`)
    .all(date)
}
