import {
  LayoutDashboard,
  ShoppingCart,
  Boxes,
  ReceiptText,
  Package,
  Wallet,
  Settings
} from 'lucide-react'

// تعريف أقسام البرنامج (مصدر واحد للقائمة والصلاحيات)
export const SECTIONS = {
  cashier: { label: 'نقطة البيع', Icon: ShoppingCart },
  dashboard: { label: 'لوحة التحكم', Icon: LayoutDashboard },
  products: { label: 'المنتجات', Icon: Package },
  inventory: { label: 'المخزون', Icon: Boxes, soon: true },
  invoices: { label: 'الفواتير', Icon: ReceiptText, soon: true },
  debts: { label: 'الديون', Icon: Wallet, soon: true },
  settings: { label: 'الإعدادات', Icon: Settings, managerOnly: true }
}

export const MENU_ORDER = [
  'cashier',
  'dashboard',
  'products',
  'inventory',
  'invoices',
  'debts',
  'settings'
]

// الأقسام اللي بتتوزّع كصلاحيات (الإعدادات للمدير فقط)
export const PERMISSION_SECTIONS = ['cashier', 'dashboard', 'products', 'inventory', 'invoices', 'debts']

export const ROLE_LABEL = { manager: 'مدير', cashier: 'كاشير' }
