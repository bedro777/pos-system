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
