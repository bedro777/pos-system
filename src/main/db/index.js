import Database from 'libsql'
import { app } from 'electron'
import { join } from 'path'
import { schema } from './schema'

// قاعدة البيانات بتتخزن في مجلد بيانات المستخدم بتاع ويندوز
// (مش جوه مجلد البرنامج) عشان تفضل موجودة حتى لو البرنامج اتحدّث
const dbPath = join(app.getPath('userData'), 'pos.db')

export const db = new Database(dbPath)

export function initDatabase() {
  // WAL بيخلي القراءة والكتابة أسرع وأأمن
  db.pragma('journal_mode = WAL')
  db.exec(schema)
}
