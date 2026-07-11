import { contextBridge, ipcRenderer } from 'electron'

// الـ preload هو الجسر الآمن بين الواجهة (React) والنظام (Electron).
// بنعرّض هنا دوال محددة بس عشان الواجهة تستخدمها — مفيش وصول مباشر للنظام.
const api = {
  ping: () => ipcRenderer.invoke('ping')
  // هنضيف هنا دوال قاعدة البيانات في المرحلة الجاية:
  // getProducts, addProduct, createSale ... إلخ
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
