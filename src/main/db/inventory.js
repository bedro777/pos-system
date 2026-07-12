import { db } from './index'

// ملخص المخزون: أعداد الحالات + القيمة بسعر الشراء والربح المتوقع
export function getInventorySummary() {
  const row = db
    .prepare(
      `SELECT
         COUNT(*) AS total,
         SUM(CASE WHEN quantity > low_stock_threshold THEN 1 ELSE 0 END) AS inStock,
         SUM(CASE WHEN quantity <= low_stock_threshold AND quantity > 0 THEN 1 ELSE 0 END) AS lowStock,
         SUM(CASE WHEN quantity <= 0 THEN 1 ELSE 0 END) AS outOfStock,
         COALESCE(SUM(quantity * purchase_price), 0) AS costValue,
         COALESCE(SUM(quantity * sale_price), 0) AS saleValue
       FROM products WHERE active = 1`
    )
    .get()
  return {
    total: row.total,
    inStock: row.inStock || 0,
    lowStock: row.lowStock || 0,
    outOfStock: row.outOfStock || 0,
    costValue: row.costValue,
    saleValue: row.saleValue,
    expectedProfit: row.saleValue - row.costValue
  }
}

// توريد: إضافة كمية للمخزون (مع تحديث سعر الشراء اختياريًا)
export function addStock(productId, qty, purchasePrice) {
  const q = Number(qty) || 0
  if (q <= 0) throw new Error('الكمية غير صحيحة')
  const run = db.transaction(() => {
    if (purchasePrice != null && purchasePrice !== '' && Number(purchasePrice) >= 0) {
      db.prepare(
        "UPDATE products SET quantity = quantity + ?, purchase_price = ?, updated_at = datetime('now') WHERE id = ?"
      ).run(q, Number(purchasePrice), productId)
    } else {
      db.prepare(
        "UPDATE products SET quantity = quantity + ?, updated_at = datetime('now') WHERE id = ?"
      ).run(q, productId)
    }
    db.prepare(
      "INSERT INTO stock_movements (product_id, change_qty, reason) VALUES (?, ?, 'توريد')"
    ).run(productId, q)
  })
  run()
}

// جرد: ضبط الكمية على الرقم الفعلي وتسجيل الفرق
export function stocktake(productId, actualQty) {
  const actual = Number(actualQty)
  if (isNaN(actual) || actual < 0) throw new Error('الكمية غير صحيحة')
  const p = db.prepare('SELECT quantity FROM products WHERE id = ?').get(productId)
  if (!p) throw new Error('الصنف غير موجود')
  const delta = actual - p.quantity
  const run = db.transaction(() => {
    db.prepare("UPDATE products SET quantity = ?, updated_at = datetime('now') WHERE id = ?").run(
      actual,
      productId
    )
    if (delta !== 0) {
      db.prepare(
        "INSERT INTO stock_movements (product_id, change_qty, reason) VALUES (?, ?, 'جرد')"
      ).run(productId, delta)
    }
  })
  run()
}

// سجل حركة صنف
export function getMovements(productId) {
  return db
    .prepare(
      `SELECT change_qty, reason, created_at
       FROM stock_movements WHERE product_id = ?
       ORDER BY created_at DESC, id DESC LIMIT 100`
    )
    .all(productId)
}
