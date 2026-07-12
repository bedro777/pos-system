import { useState } from 'react'
import {
  LayoutDashboard,
  ShoppingCart,
  Boxes,
  ReceiptText,
  Package,
  Wallet,
  Settings,
  Bell,
  MessageSquare,
  Headphones
} from 'lucide-react'
import DashboardPage from './pages/DashboardPage'
import CashierPage from './pages/CashierPage'
import ProductsPage from './pages/ProductsPage'

const MENU = [
  { key: 'cashier', Icon: ShoppingCart, label: 'نقطة البيع' },
  { key: 'dashboard', Icon: LayoutDashboard, label: 'لوحة التحكم' },
  { key: 'products', Icon: Package, label: 'المنتجات' },
  { key: 'inventory', Icon: Boxes, label: 'المخزون', soon: true },
  { key: 'invoices', Icon: ReceiptText, label: 'الفواتير', soon: true },
  { key: 'debts', Icon: Wallet, label: 'الديون', soon: true },
  { key: 'settings', Icon: Settings, label: 'الإعدادات', soon: true }
]

const TITLES = {
  dashboard: 'أهلاً بيك، أدمن 👋',
  cashier: 'نقطة البيع',
  products: 'المنتجات والمخزون'
}

function App() {
  const [page, setPage] = useState('cashier')

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-logo">
            <ShoppingCart size={20} strokeWidth={2.2} />
          </span>
          <div className="brand-text">
            <b>كاشير مصر</b>
            <small>نقطة بيع</small>
          </div>
        </div>

        <nav className="menu">
          <span className="menu-label">الرئيسية</span>
          {MENU.map((item) => (
            <button
              key={item.key}
              className={`menu-item ${page === item.key ? 'active' : ''}`}
              onClick={() => !item.soon && setPage(item.key)}
              disabled={item.soon}
              title={item.soon ? 'قريبًا' : ''}
            >
              <item.Icon className="menu-icon" size={20} strokeWidth={1.9} />
              <span>{item.label}</span>
              {item.soon && <span className="soon-tag">قريبًا</span>}
            </button>
          ))}
        </nav>

        <div className="sidebar-help">
          <Headphones size={18} strokeWidth={1.9} />
          <span>محتاج مساعدة؟ تواصل معنا</span>
        </div>
      </aside>

      <div className="content">
        <header className="topbar">
          <span className="topbar-title">{TITLES[page] || ''}</span>
          <div className="topbar-actions">
            <button className="topbar-icon">
              <Bell size={18} strokeWidth={1.9} />
              <span className="topbar-badge">3</span>
            </button>
            <button className="topbar-icon">
              <MessageSquare size={18} strokeWidth={1.9} />
            </button>
            <div className="topbar-user">
              <span className="avatar">أ</span>
              <span>أدمن</span>
            </div>
          </div>
        </header>

        <div className="route" key={page}>
          {page === 'dashboard' && <DashboardPage />}
          {page === 'cashier' && <CashierPage />}
          {page === 'products' && <ProductsPage />}
        </div>
      </div>
    </div>
  )
}

export default App
