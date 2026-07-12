import { useEffect, useMemo, useState } from 'react'
import { Headphones, LogOut, ShoppingCart, Sun, Moon } from 'lucide-react'
import { SECTIONS, MENU_ORDER, ROLE_LABEL } from './sections'
import DashboardPage from './pages/DashboardPage'
import CashierPage from './pages/CashierPage'
import ProductsPage from './pages/ProductsPage'
import InventoryPage from './pages/InventoryPage'
import InvoicesPage from './pages/InvoicesPage'
import DebtsPage from './pages/DebtsPage'
import SettingsPage from './pages/SettingsPage'
import LoginScreen from './pages/LoginScreen'
import NotificationsBell from './components/NotificationsBell'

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
  const [theme, setTheme] = useState(() => localStorage.getItem('pos_theme') || 'light')
  const [notifs, setNotifs] = useState(null)

  function loadSettings() {
    window.api.settings.get().then(setSettings)
  }
  function loadNotifs() {
    window.api.notifications.get().then(setNotifs)
  }

  useEffect(() => {
    loadSettings()
  }, [])

  // تطبيق الوضع الليلي/النهاري
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('pos_theme', theme)
  }, [theme])

  // إلغاء تغيير أرقام الخانات بعجلة الماوس
  useEffect(() => {
    function onWheel() {
      const el = document.activeElement
      if (el && el.tagName === 'INPUT' && el.type === 'number') el.blur()
    }
    document.addEventListener('wheel', onWheel, { passive: true })
    return () => document.removeEventListener('wheel', onWheel)
  }, [])

  // تحديث التنبيهات عند الدخول وعند تغيير الصفحة
  useEffect(() => {
    if (user) loadNotifs()
  }, [user, page])

  const menu = useMemo(
    () => MENU_ORDER.filter((key) => hasAccess(user, key)).map((key) => ({ key, ...SECTIONS[key] })),
    [user]
  )

  function handleLogin(u) {
    setUser(u)
    const first = MENU_ORDER.find((k) => hasAccess(u, k) && !SECTIONS[k].soon) || 'cashier'
    setPage(first)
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
            <NotificationsBell data={notifs} onRefresh={loadNotifs} onGoTo={setPage} />
            <button
              className="topbar-icon"
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              title={theme === 'dark' ? 'الوضع النهاري' : 'الوضع الليلي'}
            >
              {theme === 'dark' ? <Sun size={18} strokeWidth={1.9} /> : <Moon size={18} strokeWidth={1.9} />}
            </button>
            <div className="topbar-user">
              <span className="avatar">{user.name.charAt(0)}</span>
              <div className="topbar-user-info">
                <b>{user.name}</b>
                <small>{ROLE_LABEL[user.role]}</small>
              </div>
            </div>
            <button className="topbar-icon logout" onClick={() => setUser(null)} title="تسجيل خروج">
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
          {page === 'settings' && <SettingsPage currentUser={user} onSettingsChange={loadSettings} />}
        </div>
      </div>
    </div>
  )
}

export default App
