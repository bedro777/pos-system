import { db } from './index'

export function listProducts(search = '') {
  const like = `%${search}%`
  return db
    .prepare(
      `SELECT * FROM products
       WHERE active = 1 AND (name LIKE ? OR barcode LIKE ?)
       ORDER BY name ASC`
    )
    .all(like, like)
}

export function getProductByBarcode(barcode) {
  return db.prepare('SELECT * FROM products WHERE barcode = ? AND active = 1').get(barcode) || null
}

export function createProduct(product) {
  const { barcode, name, salePrice, quantity, lowStockThreshold, soldByWeight, isUnlimited } = product
  const unit = soldByWeight ? 'كيلو' : 'قطعة'
  const info = db
    .prepare(
      `INSERT INTO products
       (barcode, name, sale_price, quantity, unit, low_stock_threshold, sold_by_weight, is_unlimited)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      barcode || null,
      name,
      salePrice || 0,
      quantity || 0,
      unit,
      lowStockThreshold ?? 5,
      soldByWeight ? 1 : 0,
      isUnlimited ? 1 : 0
    )
  return Number(info.lastInsertRowid)
}

export function updateProduct(id, product) {
  const { barcode, name, salePrice, quantity, lowStockThreshold, soldByWeight, isUnlimited } = product
  const unit = soldByWeight ? 'كيلو' : 'قطعة'
  db.prepare(
    `UPDATE products SET
       barcode = ?, name = ?, sale_price = ?, quantity = ?, unit = ?,
       low_stock_threshold = ?, sold_by_weight = ?, is_unlimited = ?,
       updated_at = datetime('now')
     WHERE id = ?`
  ).run(
    barcode || null,
    name,
    salePrice || 0,
    quantity || 0,
    unit,
    lowStockThreshold ?? 5,
    soldByWeight ? 1 : 0,
    isUnlimited ? 1 : 0,
    id
  )
}

export function deleteProduct(id) {
  // حذف ناعم: الصنف يختفي من القوائم لكن سجل مبيعاته يفضل محفوظ.
  // بنفرّغ الباركود عشان نقدر نعيد استخدامه لصنف جديد.
  db.prepare("UPDATE products SET active = 0, barcode = NULL, updated_at = datetime('now') WHERE id = ?").run(id)
}

export function listCategories() {
  return db.prepare('SELECT * FROM categories ORDER BY name ASC').all()
}

export function createCategory(name) {
  const info = db.prepare('INSERT INTO categories (name) VALUES (?)').run(name)
  return Number(info.lastInsertRowid)
}
