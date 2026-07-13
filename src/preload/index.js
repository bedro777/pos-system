import { contextBridge, ipcRenderer } from 'electron'

// الـ preload هو الجسر الآمن بين الواجهة (React) والنظام (Electron).
// بنعرّض هنا دوال محددة بس عشان الواجهة تستخدمها — مفيش وصول مباشر للنظام.
const api = {
  ping: () => ipcRenderer.invoke('ping'),

  products: {
    list: (search) => ipcRenderer.invoke('products:list', search),
    getByBarcode: (barcode) => ipcRenderer.invoke('products:getByBarcode', barcode),
    create: (product) => ipcRenderer.invoke('products:create', product),
    update: (id, product) => ipcRenderer.invoke('products:update', id, product),
    delete: (id) => ipcRenderer.invoke('products:delete', id)
  },

  categories: {
    list: () => ipcRenderer.invoke('categories:list'),
    create: (name) => ipcRenderer.invoke('categories:create', name)
  },

  sales: {
    create: (items, payment) => ipcRenderer.invoke('sales:create', items, payment),
    daily: (date) => ipcRenderer.invoke('sales:daily', date)
  },

  invoices: {
    list: (filters) => ipcRenderer.invoke('invoices:list', filters),
    details: (id) => ipcRenderer.invoke('invoices:details', id),
    return: (id, lines) => ipcRenderer.invoke('invoices:return', id, lines)
  },

  dashboard: {
    stats: () => ipcRenderer.invoke('dashboard:stats')
  },

  auth: {
    loginUsers: () => ipcRenderer.invoke('auth:loginUsers'),
    login: (id, password) => ipcRenderer.invoke('auth:login', id, password),
    loginByName: (name, password) => ipcRenderer.invoke('auth:loginByName', name, password),
    permissionKeys: () => ipcRenderer.invoke('auth:permissionKeys')
  },

  users: {
    list: () => ipcRenderer.invoke('users:list'),
    create: (user) => ipcRenderer.invoke('users:create', user),
    update: (id, user) => ipcRenderer.invoke('users:update', id, user),
    delete: (id) => ipcRenderer.invoke('users:delete', id)
  },

  settings: {
    get: () => ipcRenderer.invoke('settings:get'),
    update: (data) => ipcRenderer.invoke('settings:update', data)
  },

  inventory: {
    summary: () => ipcRenderer.invoke('inventory:summary'),
    addStock: (id, qty, price) => ipcRenderer.invoke('inventory:addStock', id, qty, price),
    stocktake: (id, actual) => ipcRenderer.invoke('inventory:stocktake', id, actual),
    movements: (id) => ipcRenderer.invoke('inventory:movements', id)
  },

  debts: {
    search: (q) => ipcRenderer.invoke('debts:search', q),
    list: (q) => ipcRenderer.invoke('debts:list', q),
    summary: () => ipcRenderer.invoke('debts:summary'),
    invoices: (id) => ipcRenderer.invoke('debts:invoices', id),
    payments: (id) => ipcRenderer.invoke('debts:payments', id),
    balance: (id) => ipcRenderer.invoke('debts:balance', id),
    addPayment: (id, amount) => ipcRenderer.invoke('debts:addPayment', id, amount)
  },

  backup: {
    now: () => ipcRenderer.invoke('backup:now'),
    restore: () => ipcRenderer.invoke('backup:restore')
  },

  notifications: {
    get: () => ipcRenderer.invoke('notifications:get')
  },

  print: {
    silent: () => ipcRenderer.invoke('print:silent')
  }
}

if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  window.api = api
}
