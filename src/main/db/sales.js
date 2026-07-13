import { db } from './index'
import { findOrCreateCustomer } from './debts'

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
    `INSERT INTO sales (day_seq, total, payment_method, payment_type, paid_amount, status, customer_id)
     VALUES (?, ?, ?, ?, ?, 'paid', ?)`
  )
  const insertItem = db.prepare(
    `INSERT INTO sale_items (sale_id, product_id, product_name, unit_price, quantity, line_total, is_weight)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  )
  const decStock = db.prepare(
    `UPDATE products SET quantity = quantity - ?, updated_at = datetime('now') WHERE id = ?`
  )
  const logMovement = db.prepare(
    `INSERT INTO stock_movements (product_id, change_qty, reason) VALUES (?, ?, 'بيع')`
  )

  const run = db.transaction((items) => {
    // للبيع بالآجل: نلاقي/ننشئ العميل
    let customerId = payment.customerId || null
    if (type === 'credit' && !customerId && payment.customerName) {
      customerId = findOrCreateCustomer(payment.customerName)
    }

    // الرقم اليومي = عدد فواتير النهاردة + 1
    const daySeq =
      db
        .prepare("SELECT COUNT(*) AS c FROM sales WHERE date(created_at) = date('now', 'localtime')")
        .get().c + 1

    const saleInfo = insertSale.run(daySeq, total, method, type, paidAmount, customerId)
    const saleId = Number(saleInfo.lastInsertRowid)

    // توزيع قيمة الفاتورة على طرق الدفع (يدعم المقسّم)
    let splits = payment.splits
    if (!splits || splits.length === 0) {
      if (type === 'credit') {
        splits = []
        if (paidAmount > 0) splits.push({ method: 'نقدي', amount: paidAmount })
        const owed = total - paidAmount
        if (owed > 0) splits.push({ method: 'آجل', amount: owed })
      } else {
        splits = [{ method, amount: total }]
      }
    }
    const insPay = db.prepare('INSERT INTO sale_payments (sale_id, method, amount) VALUES (?, ?, ?)')
    for (const s of splits) {
      if (s.amount > 0) insPay.run(saleId, s.method, s.amount)
    }

    for (const item of items) {
      const lineTotal = item.unitPrice * item.quantity
      insertItem.run(saleId, item.productId, item.name, item.unitPrice, item.quantity, lineTotal, item.isWeight ? 1 : 0)
      // المنتجات غير المحدودة (زي اللبان) مبنخصمش من مخزونها
      const p = db.prepare('SELECT is_unlimited FROM products WHERE id = ?').get(item.productId)
      if (!p || !p.is_unlimited) {
        decStock.run(item.quantity, item.productId)
        logMovement.run(item.productId, -item.quantity)
      }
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
  const sale = db
    .prepare(
      'SELECT s.*, c.name AS customer_name FROM sales s LEFT JOIN customers c ON c.id = s.customer_id WHERE s.id = ?'
    )
    .get(id)
  if (!sale) return null
  const items = db.prepare('SELECT * FROM sale_items WHERE sale_id = ?').all(id)
  const payments = db.prepare('SELECT method, amount FROM sale_payments WHERE sale_id = ?').all(id)
  return { ...sale, items, payments }
}

/**
 * استرجاع أصناف من فاتورة (كلي أو جزئي).
 * lines: [{ itemId, qty }] — بيرجّع الكميات للمخزون ويحدّث حالة الفاتورة.
 */
export function returnInvoice(saleId, lines) {
  const sale = db.prepare('SELECT * FROM sales WHERE id = ?').get(saleId)
  if (!sale) throw new Error('الفاتورة غير موجودة')

  const run = db.transaction((lines) => {
    let returnedValue = 0

    for (const line of lines) {
      const qty = Number(line.qty) || 0
      if (qty <= 0) continue
      const item = db.prepare('SELECT * FROM sale_items WHERE id = ? AND sale_id = ?').get(line.itemId, saleId)
      if (!item) continue
      const remaining = item.quantity - item.returned_qty
      const take = Math.min(qty, remaining)
      if (take <= 0) continue

      db.prepare('UPDATE sale_items SET returned_qty = returned_qty + ? WHERE id = ?').run(take, item.id)
      db.prepare(
        "UPDATE products SET quantity = quantity + ?, updated_at = datetime('now') WHERE id = ?"
      ).run(take, item.product_id)
      db.prepare(
        "INSERT INTO stock_movements (product_id, change_qty, reason) VALUES (?, ?, 'استرجاع')"
      ).run(item.product_id, take)

      returnedValue += item.unit_price * take
    }

    // تحديث المبلغ المسترجع والحالة
    const totals = db
      .prepare(
        'SELECT COALESCE(SUM(quantity),0) AS q, COALESCE(SUM(returned_qty),0) AS r FROM sale_items WHERE sale_id = ?'
      )
      .get(saleId)
    let status = 'paid'
    if (totals.r >= totals.q && totals.r > 0) status = 'returned'
    else if (totals.r > 0) status = 'partial'

    db.prepare(
      'UPDATE sales SET returned_amount = returned_amount + ?, status = ? WHERE id = ?'
    ).run(returnedValue, status, saleId)

    // فواتير الكاش (نقدي/فودافون/مقسّم): الاسترجاع بيطلّع فلوس من الدرج
    // فبنسجّل حركة نقدي سالبة (بتقلّل كاش اليوم في التقفيل).
    // فواتير الآجل: الاسترجاع بيقلّل الدين بس (متسجّل في returned_amount) بدون فلوس.
    if (sale.payment_type !== 'credit' && returnedValue > 0) {
      db.prepare("INSERT INTO sale_payments (sale_id, method, amount) VALUES (?, 'نقدي', ?)").run(
        saleId,
        -returnedValue
      )
    }

    return { status, returnedValue }
  })

  return run(lines)
}

export function getDailySales(date) {
  return db
    .prepare(`SELECT * FROM sales WHERE date(created_at) = date(?) ORDER BY created_at DESC`)
    .all(date)
}
