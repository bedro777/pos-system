import Database from 'libsql'
import { app } from 'electron'
import { join } from 'path'
import { schema } from './schema'
import { seedDefaultAdmin } from './auth'
import { seedSettings } from './settings'

// قاعدة البيانات بتتخزن في مجلد بيانات المستخدم بتاع ويندوز
// (مش جوه مجلد البرنامج) عشان تفضل موجودة حتى لو البرنامج اتحدّث
const dbPath = join(app.getPath('userData'), 'pos.db')

export const db = new Database(dbPath)

export function initDatabase() {
  // WAL بيخلي القراءة والكتابة أسرع وأأمن
  db.pragma('journal_mode = WAL')
  db.exec(schema)
  migrate()
  seedSettings()
  seedDefaultAdmin()
}

// ترقيات على قواعد البيانات القديمة اللي اتعملت قبل إضافة أعمدة جديدة
function addColumnIfMissing(table, column, definition) {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all()
  if (!cols.some((c) => c.name === column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`)
    return true
  }
  return false
}

function migrate() {
  addColumnIfMissing('products', 'active', 'INTEGER NOT NULL DEFAULT 1')
  addColumnIfMissing('products', 'sold_by_weight', 'INTEGER NOT NULL DEFAULT 0')
  addColumnIfMissing('products', 'is_unlimited', 'INTEGER NOT NULL DEFAULT 0')

  // أعمدة الفواتير الجديدة
  const addedDaySeq = addColumnIfMissing('sales', 'day_seq', 'INTEGER NOT NULL DEFAULT 0')
  addColumnIfMissing('sales', 'payment_method', "TEXT NOT NULL DEFAULT 'نقدي'")
  addColumnIfMissing('sales', 'payment_type', "TEXT NOT NULL DEFAULT 'cash'")
  addColumnIfMissing('sales', 'paid_amount', 'REAL')
  addColumnIfMissing('sales', 'status', "TEXT NOT NULL DEFAULT 'paid'")
  addColumnIfMissing('sales', 'returned_amount', 'REAL NOT NULL DEFAULT 0')
  addColumnIfMissing('sales', 'customer_id', 'INTEGER')
  addColumnIfMissing('sale_items', 'returned_qty', 'REAL NOT NULL DEFAULT 0')
  addColumnIfMissing('sale_items', 'is_weight', 'INTEGER NOT NULL DEFAULT 0')

  // تعبئة جدول توزيع الدفع من الفواتير القديمة (مرة واحدة)
  const noPayments = db.prepare('SELECT COUNT(*) AS c FROM sale_payments').get().c === 0
  const hasSales = db.prepare('SELECT COUNT(*) AS c FROM sales').get().c > 0
  if (noPayments && hasSales) {
    const sales = db.prepare('SELECT id, total, returned_amount, paid_amount, payment_method, payment_type FROM sales').all()
    const ins = db.prepare('INSERT INTO sale_payments (sale_id, method, amount) VALUES (?, ?, ?)')
    const fill = db.transaction(() => {
      for (const s of sales) {
        const paid = s.paid_amount == null ? s.total : s.paid_amount
        if (s.payment_type === 'credit') {
          if (paid > 0) ins.run(s.id, 'نقدي', paid)
          const owed = s.total - (s.returned_amount || 0) - paid
          if (owed > 0) ins.run(s.id, 'آجل', owed)
        } else {
          ins.run(s.id, s.payment_method || 'نقدي', s.total)
        }
      }
    })
    fill()
  }

  // تعبئة الترقيم اليومي للفواتير القديمة (رقم متسلسل داخل كل يوم)
  if (addedDaySeq) {
    db.exec(`
      UPDATE sales SET day_seq = (
        SELECT COUNT(*) FROM sales s2
        WHERE date(s2.created_at) = date(sales.created_at) AND s2.id <= sales.id
      ) WHERE day_seq = 0
    `)
  }
}
