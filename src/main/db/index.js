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
function migrate() {
  const cols = db.prepare('PRAGMA table_info(products)').all()
  if (!cols.some((c) => c.name === 'active')) {
    db.exec('ALTER TABLE products ADD COLUMN active INTEGER NOT NULL DEFAULT 1')
  }
}
