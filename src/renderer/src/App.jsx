import { useEffect, useMemo, useState } from 'react'
import { Bell, MessageSquare, Headphones, LogOut, ShoppingCart } from 'lucide-react'
import { SECTIONS, MENU_ORDER, ROLE_LABEL } from './sections'
import DashboardPage from './pages/DashboardPage'
import CashierPage from './pages/CashierPage'
import ProductsPage from './pages/ProductsPage'
import InventoryPage from './pages/InventoryPage'
import InvoicesPage from './pages/InvoicesPage'
import DebtsPage from './pages/DebtsPage'
import SettingsPage from './pages/SettingsPage'
import LoginScreen from './pages/LoginScreen'

const TITLES = {
  dashboard: 'لوحة التحكم',
  cashier: 'نقطة البيع',
  products: 'المنتجات والمخزون',
  inventory: 'المخزون',
  invoices: 'الفواتير',
  debts: 'الديون',
  settings: 'الإعدادات'
}

function hasAccess(user, key) {
  if (!user) return false
  if (user.role === 'manager') return true
  if (SECTIONS[key].managerOnly) return false
  return user.permissions.includes(key)
}

function App() {
  const [user, setUser] = useState(null)
  const [settings, setSettings] = useState({ store_name: 'كاشير مصر', phone: '' })
  const [page, setPage] = useState('cashier')

  function loadSettings() {
    window.api.settings.get().then(setSettings)
  }

  useEffect(() => {
    loadSettings()
  }, [])

  // القائمة المتاحة حسب صلاحيات المستخدم
  const menu = useMemo(
    () => MENU_ORDER.filter((key) => hasAccess(user, key)).map((key) => ({ key, ...SECTIONS[key] })),
    [user]
  )

  function handleLogin(u) {
    setUser(u)
    // أول صفحة متاحة (نفضّل نقطة البيع)
    const first = MENU_ORDER.find((k) => hasAccess(u, k) && !SECTIONS[k].soon) || 'cashier'
    setPage(first)
  }

  function logout() {
    setUser(null)
  }

  if (!user) {
    return <LoginScreen storeName={settings.store_name} onLogin={handleLogin} />
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-logo">
            <ShoppingCart size={20} strokeWidth={2.2} />
          </span>
          <div className="brand-text">
            <b>{settings.store_name}</b>
            <small>نقطة بيع</small>
          </div>
        </div>

        <nav className="menu">
          <span className="menu-label">الرئيسية</span>
          {menu.map((item) => (
            <button
              key={item.key}
              className={`menu-item ${page === item.key ? 'active' : ''}`}
              onClick={() => !item.soon && setPage(item.key)}
              disabled={item.soon}
              title={item.soon ? 'قريبًا' : ''}
            >
              <item.Icon className="menu-icon" size={18} strokeWidth={1.9} />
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
              <span className="avatar">{user.name.charAt(0)}</span>
              <div className="topbar-user-info">
                <b>{user.name}</b>
                <small>{ROLE_LABEL[user.role]}</small>
              </div>
            </div>
            <button className="topbar-icon logout" onClick={logout} title="تسجيل خروج">
              <LogOut size={18} strokeWidth={1.9} />
            </button>
          </div>
        </header>

        <div className="route" key={page}>
          {page === 'dashboard' && <DashboardPage />}
          {page === 'cashier' && <CashierPage />}
          {page === 'products' && <ProductsPage />}
          {page === 'inventory' && <InventoryPage />}
          {page === 'invoices' && <InvoicesPage />}
          {page === 'debts' && <DebtsPage />}
          {page === 'settings' && (
            <SettingsPage currentUser={user} onSettingsChange={loadSettings} />
          )}
        </div>
      </div>
    </div>
  )
}

export default App
