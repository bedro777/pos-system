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
import { createSale, getDailySales } from './db/sales'
import { getDashboardStats } from './db/stats'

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
ipcMain.handle('sales:create', (_e, items) => createSale(items))
ipcMain.handle('sales:daily', (_e, date) => getDailySales(date))

// ===== لوحة التحكم =====
ipcMain.handle('dashboard:stats', () => getDashboardStats())
