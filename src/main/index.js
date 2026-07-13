import { app, shell, BrowserWindow, ipcMain } from 'electron'
import { join } from 'path'
import { initDatabase } from './db'
import {
  listProducts,
  getProductByBarcode,
  createProduct,
  updateProduct,
  deleteProduct,
  listCategories,
  createCategory
} from './db/products'
import { createSale, getDailySales, getInvoices, getInvoiceDetails, returnInvoice } from './db/sales'
import { getDashboardStats } from './db/stats'
import { backupNow, autoBackup, restoreBackup } from './backup'
import { getNotifications } from './db/notifications'
import { loginUsers, listUsers, createUser, updateUser, deleteUser, login, loginByName, PERMISSION_KEYS } from './db/auth'
import { getSettings, updateSettings } from './db/settings'
import { getInventorySummary, addStock, stocktake, getMovements } from './db/inventory'
import {
  searchCustomers,
  listDebtors,
  getCustomerInvoices,
  getCustomerPayments,
  getCustomerBalance,
  addPayment,
  getDebtsSummary
} from './db/debts'

let mainWindow

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1024,
    minHeight: 700,
    show: false,
    title: 'كاشير مصر - نقطة بيع',
    autoHideMenuBar: true,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false,
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow.show()
  })

  // فتح الروابط الخارجية في المتصفح مش داخل البرنامج
  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  // في وضع التطوير بنحمّل من سيرفر Vite، وفي الإنتاج من الملف المبني
  if (process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

app.whenReady().then(async () => {
  await initDatabase()
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

// نسخة احتياطية تلقائية عند إغلاق البرنامج
let didAutoBackup = false
app.on('before-quit', () => {
  if (!didAutoBackup) {
    didAutoBackup = true
    autoBackup()
  }
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

// مثال بسيط للتواصل بين الواجهة والنظام — هنستخدمه بكثرة في المراحل الجاية
ipcMain.handle('ping', () => 'pong')

// ===== الأصناف =====
ipcMain.handle('products:list', (_e, search) => listProducts(search))
ipcMain.handle('products:getByBarcode', (_e, barcode) => getProductByBarcode(barcode))
ipcMain.handle('products:create', (_e, product) => createProduct(product))
ipcMain.handle('products:update', (_e, id, product) => updateProduct(id, product))
ipcMain.handle('products:delete', (_e, id) => deleteProduct(id))

// ===== الفئات =====
ipcMain.handle('categories:list', () => listCategories())
ipcMain.handle('categories:create', (_e, name) => createCategory(name))

// ===== المبيعات =====
ipcMain.handle('sales:create', (_e, items, payment) => createSale(items, payment))
ipcMain.handle('sales:daily', (_e, date) => getDailySales(date))

// ===== الفواتير =====
ipcMain.handle('invoices:list', (_e, filters) => getInvoices(filters))
ipcMain.handle('invoices:details', (_e, id) => getInvoiceDetails(id))
ipcMain.handle('invoices:return', (_e, id, lines) => returnInvoice(id, lines))

// ===== لوحة التحكم =====
ipcMain.handle('dashboard:stats', () => getDashboardStats())

// ===== المصادقة والمستخدمين =====
ipcMain.handle('auth:loginUsers', () => loginUsers())
ipcMain.handle('auth:login', (_e, id, password) => login(id, password))
ipcMain.handle('auth:loginByName', (_e, name, password) => loginByName(name, password))
ipcMain.handle('auth:permissionKeys', () => PERMISSION_KEYS)
ipcMain.handle('users:list', () => listUsers())
ipcMain.handle('users:create', (_e, user) => createUser(user))
ipcMain.handle('users:update', (_e, id, user) => updateUser(id, user))
ipcMain.handle('users:delete', (_e, id) => deleteUser(id))

// ===== الإعدادات =====
ipcMain.handle('settings:get', () => getSettings())
ipcMain.handle('settings:update', (_e, data) => updateSettings(data))

// ===== المخزون =====
ipcMain.handle('inventory:summary', () => getInventorySummary())
ipcMain.handle('inventory:addStock', (_e, id, qty, price) => addStock(id, qty, price))
ipcMain.handle('inventory:stocktake', (_e, id, actual) => stocktake(id, actual))
ipcMain.handle('inventory:movements', (_e, id) => getMovements(id))

// ===== الطباعة الصامتة (بدون نافذة) =====
ipcMain.handle('print:silent', () => {
  return new Promise((resolve) => {
    if (!mainWindow) return resolve({ ok: false })
    mainWindow.webContents.print(
      { silent: true, printBackground: true, margins: { marginType: 'none' } },
      (success) => resolve({ ok: success })
    )
  })
})

// ===== التنبيهات =====
ipcMain.handle('notifications:get', () => getNotifications())

// ===== النسخ الاحتياطي =====
ipcMain.handle('backup:now', () => backupNow(mainWindow))
ipcMain.handle('backup:restore', async () => {
  const res = await restoreBackup(mainWindow)
  if (res.ok) {
    app.relaunch()
    app.exit(0)
  }
  return res
})

// ===== العملاء والديون =====
ipcMain.handle('debts:search', (_e, q) => searchCustomers(q))
ipcMain.handle('debts:list', (_e, q) => listDebtors(q))
ipcMain.handle('debts:summary', () => getDebtsSummary())
ipcMain.handle('debts:invoices', (_e, id) => getCustomerInvoices(id))
ipcMain.handle('debts:payments', (_e, id) => getCustomerPayments(id))
ipcMain.handle('debts:balance', (_e, id) => getCustomerBalance(id))
ipcMain.handle('debts:addPayment', (_e, id, amount) => addPayment(id, amount))
