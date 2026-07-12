import { useState } from 'react'
import DashboardPage from './pages/DashboardPage'
import CashierPage from './pages/CashierPage'
import ProductsPage from './pages/ProductsPage'

const MENU = [
  { key: 'dashboard', icon: '📊', label: 'لوحة التحكم' },
  { key: 'cashier', icon: '🧾', label: 'البيع (الكاشير)' },
  { key: 'products', icon: '📦', label: 'الأصناف' },
  { key: 'categories', icon: '🗂️', label: 'الفئات', soon: true },
  { key: 'customers', icon: '👥', label: 'العملاء', soon: true },
  { key: 'suppliers', icon: '🚚', label: 'الموردين', soon: true },
  { key: 'purchases', icon: '🛒', label: 'المشتريات', soon: true },
  { key: 'inventory', icon: '📋', label: 'المخزون', soon: true },
  { key: 'expenses', icon: '💸', label: 'المصروفات', soon: true },
  { key: 'reports', icon: '📈', label: 'التقارير', soon: true },
  { key: 'users', icon: '👤', label: 'المستخدمين', soon: true },
  { key: 'settings', icon: '⚙️', label: 'الإعدادات', soon: true }
]

const TITLES = {
  dashboard: 'أهلاً بيك، أدمن 👋',
  cashier: 'الكاشير',
  products: 'الأصناف والمخزون'
}

function App() {
  const [page, setPage] = useState('dashboard')

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <span className="logo">🛒</span>
          <div className="brand-text">
            <b>كاشير مصر</b>
            <small>نقطة بيع</small>
          </div>
        </div>
        <nav className="menu">
          {MENU.map((item) => (
            <button
              key={item.key}
              className={`menu-item ${page === item.key ? 'active' : ''}`}
              onClick={() => !item.soon && setPage(item.key)}
              disabled={item.soon}
              title={item.soon ? 'قريبًا' : ''}
            >
              <span className="menu-icon">{item.icon}</span>
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
        <div className="sidebar-help">
          <span>🎧</span>
          <span>محتاج مساعدة؟ تواصل معنا</span>
        </div>
      </aside>

      <div className="content">
        <header className="topbar">
          <span className="topbar-title">{TITLES[page] || ''}</span>
          <div className="topbar-actions">
            <button className="topbar-icon">
              🔔<span className="topbar-badge">3</span>
            </button>
            <button className="topbar-icon">💬</button>
            <div className="topbar-user">
              <span className="avatar">أ</span>
              <span>أدمن</span>
            </div>
          </div>
        </header>

        {page === 'dashboard' && <DashboardPage />}
        {page === 'cashier' && <CashierPage />}
        {page === 'products' && <ProductsPage />}
      </div>
    </div>
  )
}

export default App
