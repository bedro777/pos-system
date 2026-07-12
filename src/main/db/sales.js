import { db } from './index'

/**
 * إتمام عملية بيع: بينشئ فاتورة، بيسجل كل صنف فيها،
 * وبيخصم الكمية من المخزون — كل ده في معاملة واحدة (transaction)
 * عشان لو حصل أي خطأ في النص، مفيش نص عملية بيتسجل.
 */
const insertSale = () => db.prepare('INSERT INTO sales (total) VALUES (?)')
const insertItem = () =>
  db.prepare(
    `INSERT INTO sale_items
     (sale_id, product_id, product_name, unit_price, quantity, line_total)
     VALUES (?, ?, ?, ?, ?, ?)`
  )
const decStock = () =>
  db.prepare(`UPDATE products SET quantity = quantity - ?, updated_at = datetime('now') WHERE id = ?`)
const logMovement = () =>
  db.prepare(`INSERT INTO stock_movements (product_id, change_qty, reason) VALUES (?, ?, 'بيع')`)

export function createSale(items) {
  if (!items || items.length === 0) {
    throw new Error('لا يوجد أصناف في الفاتورة')
  }

  const total = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0)

  const run = db.transaction((items) => {
    const saleInfo = insertSale().run(total)
    const saleId = Number(saleInfo.lastInsertRowid)

    for (const item of items) {
      const lineTotal = item.unitPrice * item.quantity
      insertItem().run(saleId, item.productId, item.name, item.unitPrice, item.quantity, lineTotal)
      decStock().run(item.quantity, item.productId)
      logMovement().run(item.productId, -item.quantity)
    }

    return saleId
  })

  const saleId = run(items)
  return { saleId, total }
}

export function getDailySales(date) {
  // date بصيغة YYYY-MM-DD
  return db
    .prepare(`SELECT * FROM sales WHERE date(created_at) = date(?) ORDER BY created_at DESC`)
    .all(date)
}
