import { app, dialog } from 'electron'
import { join } from 'path'
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  statSync,
  unlinkSync
} from 'fs'
import { db } from './db'

const dbPath = join(app.getPath('userData'), 'pos.db')
const backupsDir = join(app.getPath('userData'), 'backups')

// دمج ملف WAL في قاعدة البيانات قبل النسخ عشان النسخة تكون كاملة
function checkpoint() {
  try {
    db.pragma('wal_checkpoint(TRUNCATE)')
  } catch {
    // تجاهل
  }
}

function stamp() {
  return new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')
}

// نسخة يدوية: المستخدم يختار المكان (فلاشة مثلاً)
export async function backupNow(win) {
  checkpoint()
  const res = await dialog.showSaveDialog(win, {
    title: 'حفظ نسخة احتياطية',
    defaultPath: `نسخة-كاشير-${stamp()}.db`,
    filters: [{ name: 'قاعدة بيانات', extensions: ['db'] }]
  })
  if (res.canceled || !res.filePath) return { ok: false }
  copyFileSync(dbPath, res.filePath)
  return { ok: true, path: res.filePath }
}

// نسخة تلقائية في مجلد بيانات المستخدم (بتتنادى عند الإغلاق)
export function autoBackup() {
  try {
    checkpoint()
    if (!existsSync(backupsDir)) mkdirSync(backupsDir, { recursive: true })
    copyFileSync(dbPath, join(backupsDir, `تلقائي-${stamp()}.db`))
    // نحتفظ بآخر 15 نسخة تلقائية بس
    const files = readdirSync(backupsDir)
      .filter((f) => f.startsWith('تلقائي-'))
      .map((f) => ({ f, t: statSync(join(backupsDir, f)).mtimeMs }))
      .sort((a, b) => b.t - a.t)
    files.slice(15).forEach((x) => {
      try {
        unlinkSync(join(backupsDir, x.f))
      } catch {
        // تجاهل
      }
    })
  } catch {
    // تجاهل
  }
}

// استرجاع نسخة: يستبدل قاعدة البيانات ثم البرنامج بيعيد التشغيل
export async function restoreBackup(win) {
  const res = await dialog.showOpenDialog(win, {
    title: 'استرجاع نسخة احتياطية',
    filters: [{ name: 'قاعدة بيانات', extensions: ['db'] }],
    properties: ['openFile']
  })
  if (res.canceled || !res.filePaths[0]) return { ok: false }

  const src = res.filePaths[0]
  checkpoint()
  try {
    db.close()
  } catch {
    // تجاهل
  }
  copyFileSync(src, dbPath)
  // نمسح ملفات WAL القديمة عشان ما تتعارضش مع النسخة الجديدة
  for (const ext of ['-wal', '-shm']) {
    try {
      if (existsSync(dbPath + ext)) unlinkSync(dbPath + ext)
    } catch {
      // تجاهل
    }
  }
  return { ok: true }
}
