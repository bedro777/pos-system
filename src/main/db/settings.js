import { db } from './index'

export function getSettings() {
  return db.prepare('SELECT store_name, phone FROM settings WHERE id = 1').get() || {
    store_name: 'كاشير مصر',
    phone: ''
  }
}

export function updateSettings({ storeName, phone }) {
  db.prepare('UPDATE settings SET store_name = ?, phone = ? WHERE id = 1').run(
    (storeName || '').trim() || 'كاشير مصر',
    (phone || '').trim()
  )
  return getSettings()
}

// إنشاء صف الإعدادات أول مرة
export function seedSettings() {
  db.prepare("INSERT OR IGNORE INTO settings (id, store_name, phone) VALUES (1, 'كاشير مصر', '')").run()
}
