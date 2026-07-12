import { db } from './index'
import { randomBytes, scryptSync, timingSafeEqual } from 'crypto'

// كل الصلاحيات المتاحة (الإعدادات للمدير فقط، مش ضمن اللي بيتوزّع)
export const PERMISSION_KEYS = ['cashier', 'dashboard', 'products', 'inventory', 'invoices', 'debts']

function hashPassword(password) {
  const salt = randomBytes(16).toString('hex')
  const hash = scryptSync(String(password), salt, 64).toString('hex')
  return { hash, salt }
}

function checkPassword(password, hash, salt) {
  const test = scryptSync(String(password), salt, 64).toString('hex')
  const a = Buffer.from(test, 'hex')
  const b = Buffer.from(hash, 'hex')
  return a.length === b.length && timingSafeEqual(a, b)
}

// المدير عنده كل الصلاحيات تلقائيًا
function resolvePermissions(role, permissions) {
  if (role === 'manager') return PERMISSION_KEYS.slice()
  return (permissions || []).filter((p) => PERMISSION_KEYS.includes(p))
}

function rowToUser(row) {
  if (!row) return null
  return {
    id: row.id,
    name: row.name,
    role: row.role,
    permissions: JSON.parse(row.permissions || '[]'),
    active: !!row.active
  }
}

// قائمة المستخدمين لشاشة الدخول (اسم + وظيفة فقط)
export function loginUsers() {
  return db
    .prepare("SELECT id, name, role FROM users WHERE active = 1 ORDER BY role = 'manager' DESC, name ASC")
    .all()
}

// قائمة كاملة (للمدير في الإعدادات)
export function listUsers() {
  return db
    .prepare('SELECT id, name, role, permissions, active FROM users WHERE active = 1 ORDER BY id ASC')
    .all()
    .map(rowToUser)
}

export function createUser({ name, role, password, permissions }) {
  if (!name || !name.trim()) throw new Error('الاسم مطلوب')
  if (!password) throw new Error('كلمة المرور مطلوبة')
  const { hash, salt } = hashPassword(password)
  const perms = JSON.stringify(resolvePermissions(role, permissions))
  const info = db
    .prepare(
      `INSERT INTO users (name, role, password_hash, password_salt, permissions)
       VALUES (?, ?, ?, ?, ?)`
    )
    .run(name.trim(), role || 'cashier', hash, salt, perms)
  return Number(info.lastInsertRowid)
}

export function updateUser(id, { name, role, password, permissions }) {
  const perms = JSON.stringify(resolvePermissions(role, permissions))
  if (password) {
    const { hash, salt } = hashPassword(password)
    db.prepare(
      `UPDATE users SET name = ?, role = ?, permissions = ?, password_hash = ?, password_salt = ?
       WHERE id = ?`
    ).run(name.trim(), role, perms, hash, salt, id)
  } else {
    db.prepare('UPDATE users SET name = ?, role = ?, permissions = ? WHERE id = ?').run(
      name.trim(),
      role,
      perms,
      id
    )
  }
}

export function deleteUser(id) {
  // منع حذف آخر مدير
  const user = db.prepare('SELECT role FROM users WHERE id = ?').get(id)
  if (user && user.role === 'manager') {
    const managers = db
      .prepare("SELECT COUNT(*) AS c FROM users WHERE role = 'manager' AND active = 1")
      .get().c
    if (managers <= 1) throw new Error('لا يمكن حذف آخر مدير')
  }
  db.prepare('UPDATE users SET active = 0 WHERE id = ?').run(id)
}

// تسجيل الدخول بالمعرّف: يرجّع بيانات المستخدم بدون كلمة المرور أو null
export function login(id, password) {
  const row = db.prepare('SELECT * FROM users WHERE id = ? AND active = 1').get(id)
  if (!row) return null
  if (!checkPassword(password, row.password_hash, row.password_salt)) return null
  return rowToUser(row)
}

// تسجيل الدخول بالاسم (المستخدم بيكتب اسمه)
export function loginByName(name, password) {
  const row = db
    .prepare('SELECT * FROM users WHERE name = ? AND active = 1')
    .get((name || '').trim())
  if (!row) return null
  if (!checkPassword(password, row.password_hash, row.password_salt)) return null
  return rowToUser(row)
}

// إنشاء حساب المدير الافتراضي أول مرة
export function seedDefaultAdmin() {
  const count = db.prepare('SELECT COUNT(*) AS c FROM users').get().c
  if (count === 0) {
    createUser({ name: 'مدير', role: 'manager', password: 'admin', permissions: [] })
  }
}
