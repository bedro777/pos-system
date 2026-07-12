import { db } from './index'

// رصيد الدين = (إجمالي الفواتير - المرتجع - المدفوع وقت البيع) - السداد اللاحق
const BALANCE_EXPR = `
  COALESCE((SELECT SUM(s.total - s.returned_amount - COALESCE(s.paid_amount, 0))
            FROM sales s WHERE s.customer_id = c.id), 0)
  - COALESCE((SELECT SUM(p.amount) FROM customer_payments p WHERE p.customer_id = c.id), 0)
`

// بحث بالعملاء مع رصيدهم (للكاشير وصفحة الديون)
export function searchCustomers(q = '') {
  const like = `%${q}%`
  return db
    .prepare(
      `SELECT c.id, c.name, (${BALANCE_EXPR}) AS balance
       FROM customers c
       WHERE c.name LIKE ?
       ORDER BY c.name ASC`
    )
    .all(like)
}

// العملاء المدينون فقط (رصيد > 0)
export function listDebtors(q = '') {
  return searchCustomers(q).filter((c) => c.balance > 0.005)
}

export function findOrCreateCustomer(name) {
  const nm = (name || '').trim()
  if (!nm) return null
  const existing = db.prepare('SELECT id FROM customers WHERE name = ?').get(nm)
  if (existing) return existing.id
  const info = db.prepare('INSERT INTO customers (name) VALUES (?)').run(nm)
  return Number(info.lastInsertRowid)
}

// فواتير عميل معيّن
export function getCustomerInvoices(customerId) {
  return db
    .prepare(
      `SELECT id, day_seq, total, returned_amount, COALESCE(paid_amount, 0) AS paid_amount,
              (total - returned_amount - COALESCE(paid_amount, 0)) AS remaining,
              created_at
       FROM sales WHERE customer_id = ?
       ORDER BY created_at DESC`
    )
    .all(customerId)
}

// سجل سداد العميل
export function getCustomerPayments(customerId) {
  return db
    .prepare('SELECT id, amount, created_at FROM customer_payments WHERE customer_id = ? ORDER BY created_at DESC')
    .all(customerId)
}

export function getCustomerBalance(customerId) {
  const row = db
    .prepare(`SELECT (${BALANCE_EXPR}) AS balance FROM customers c WHERE c.id = ?`)
    .get(customerId)
  return row ? row.balance : 0
}

// تسجيل سداد (تنزيل الدين)
export function addPayment(customerId, amount) {
  const a = Number(amount) || 0
  if (a <= 0) throw new Error('المبلغ غير صحيح')
  db.prepare('INSERT INTO customer_payments (customer_id, amount) VALUES (?, ?)').run(customerId, a)
  return getCustomerBalance(customerId)
}

// ملخص الديون
export function getDebtsSummary() {
  const rows = searchCustomers('')
  const debtors = rows.filter((c) => c.balance > 0.005)
  return {
    totalDebt: debtors.reduce((s, c) => s + c.balance, 0),
    debtorsCount: debtors.length
  }
}
