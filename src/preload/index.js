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
    create: (items) => ipcRenderer.invoke('sales:create', items),
    daily: (date) => ipcRenderer.invoke('sales:daily', date)
  },

  dashboard: {
    stats: () => ipcRenderer.invoke('dashboard:stats')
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
