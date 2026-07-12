import { db } from './index'
import { listDebtors } from './debts'

// تنبيهات: مخزون نافد + منخفض + عملاء عليهم ديون
export function getNotifications() {
  const outOfStock = db
    .prepare(
      "SELECT name FROM products WHERE active = 1 AND is_unlimited = 0 AND quantity <= 0 ORDER BY name LIMIT 30"
    )
    .all()
  const lowStock = db
    .prepare(
      `SELECT name, quantity FROM products
       WHERE active = 1 AND is_unlimited = 0 AND quantity > 0 AND quantity <= low_stock_threshold
       ORDER BY quantity ASC LIMIT 30`
    )
    .all()
  const debtors = listDebtors('')
  return {
    count: outOfStock.length + lowStock.length + debtors.length,
    outOfStock,
    lowStock,
    debtors
  }
}
