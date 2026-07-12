import { db } from './index'

// ملخص كامل للوحة التحكم — بيانات حقيقية من قاعدة البيانات
export function getDashboardStats() {
  return {
    today: getTodayStats(),
    productsCount: getProductsCount(),
    weekSales: getWeekSales(),
    topProducts: getTopProducts(),
    recentSales: getRecentSales(),
    inventory: getInventorySummary(),
    paymentMethods: getPaymentBreakdown(),
    todaySummary: getTodaySummary()
  }
}

// توزيع طرق الدفع (كل المبيعات، صافي المرتجع)
function getPaymentBreakdown() {
  return db
    .prepare(
      `SELECT payment_method AS method, COALESCE(SUM(total - returned_amount), 0) AS value
       FROM sales GROUP BY payment_method HAVING value > 0 ORDER BY value DESC`
    )
    .all()
}

// ملخص اليوم (بيانات حقيقية)
function getTodaySummary() {
  const TODAY = "date(created_at) = date('now', 'localtime')"
  const sumBy = (method) =>
    db
      .prepare(
        `SELECT COALESCE(SUM(total - returned_amount), 0) AS v FROM sales
         WHERE ${TODAY} AND payment_method = ?`
      )
      .get(method).v

  const all = db
    .prepare(`SELECT COUNT(*) AS c, COALESCE(SUM(total - returned_amount), 0) AS v FROM sales WHERE ${TODAY}`)
    .get()
  const cash = sumBy('نقدي')
  const wallet = sumBy('فودافون كاش')
  const creditTotal = sumBy('آجل')
  const creditPaidNow = db
    .prepare(`SELECT COALESCE(SUM(paid_amount), 0) AS v FROM sales WHERE ${TODAY} AND payment_method = 'آجل'`)
    .get().v
  const debtPayments = db
    .prepare(`SELECT COALESCE(SUM(amount), 0) AS v FROM customer_payments WHERE ${TODAY}`)
    .get().v

  return {
    totalSales: all.v,
    transactions: all.c,
    cash,
    wallet,
    creditNew: creditTotal - creditPaidNow, // الدين الجديد المتكوّن اليوم
    debtPayments,
    cashDrawer: cash + creditPaidNow + debtPayments // صافي الكاش في الدرج
  }
}

// مبيعات النهاردة + مقارنة بإمبارح
function getTodayStats() {
  const today = db
    .prepare(
      `SELECT COUNT(*) AS count, COALESCE(SUM(total - returned_amount), 0) AS total
       FROM sales WHERE date(created_at) = date('now', 'localtime')`
    )
    .get()

  const yesterday = db
    .prepare(
      `SELECT COALESCE(SUM(total - returned_amount), 0) AS total
       FROM sales WHERE date(created_at) = date('now', '-1 day', 'localtime')`
    )
    .get()

  const change =
    yesterday.total > 0
      ? ((today.total - yesterday.total) / yesterday.total) * 100
      : today.total > 0
        ? 100
        : 0

  return {
    totalSales: today.total,
    transactions: today.count,
    changePct: change
  }
}

function getProductsCount() {
  return db.prepare('SELECT COUNT(*) AS c FROM products WHERE active = 1').get().c
}

// مبيعات آخر ٧ أيام (لرسم الخط)
function getWeekSales() {
  const days = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت']
  const rows = []
  for (let i = 6; i >= 0; i--) {
    const row = db
      .prepare(
        `SELECT COALESCE(SUM(total - returned_amount), 0) AS total,
                strftime('%w', 'now', '-${i} day', 'localtime') AS dow
         FROM sales
         WHERE date(created_at) = date('now', '-${i} day', 'localtime')`
      )
      .get()
    rows.push({ day: days[Number(row.dow)], total: row.total })
  }
  return rows
}

// الأصناف الأكثر مبيعًا
function getTopProducts() {
  return db
    .prepare(
      `SELECT product_name AS name,
              SUM(quantity) AS sold,
              SUM(line_total) AS revenue
       FROM sale_items
       GROUP BY product_id
       ORDER BY sold DESC
       LIMIT 5`
    )
    .all()
}

// آخر العمليات
function getRecentSales() {
  return db
    .prepare(
      `SELECT id, total, strftime('%H:%M', created_at, 'localtime') AS time
       FROM sales ORDER BY created_at DESC LIMIT 5`
    )
    .all()
}

// ملخص المخزون: متوفر / منخفض / منتهي
function getInventorySummary() {
  const row = db
    .prepare(
      `SELECT
         COUNT(*) AS total,
         SUM(CASE WHEN quantity > low_stock_threshold THEN 1 ELSE 0 END) AS inStock,
         SUM(CASE WHEN quantity <= low_stock_threshold AND quantity > 0 THEN 1 ELSE 0 END) AS lowStock,
         SUM(CASE WHEN quantity <= 0 THEN 1 ELSE 0 END) AS outOfStock
       FROM products WHERE active = 1`
    )
    .get()

  return {
    total: row.total,
    inStock: row.inStock || 0,
    lowStock: row.lowStock || 0,
    outOfStock: row.outOfStock || 0
  }
}
