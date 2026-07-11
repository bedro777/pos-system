import { useEffect, useState } from 'react'

function App() {
  const [status, setStatus] = useState('...جاري التحقق')

  useEffect(() => {
    // بنجرّب الجسر بين الواجهة والنظام — لو رجع "pong" يبقى كل حاجة تمام
    window.api
      .ping()
      .then((res) => setStatus(res === 'pong' ? 'متصل ✓' : 'خطأ'))
      .catch(() => setStatus('فشل الاتصال بالنظام'))
  }, [])

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <span className="logo">🛒</span>
          <span>كاشير مصر</span>
        </div>
        <nav className="menu">
          <button className="menu-item active">🧾 البيع (الكاشير)</button>
          <button className="menu-item">📦 الأصناف والمخزون</button>
          <button className="menu-item">📊 التقارير</button>
          <button className="menu-item">⚙️ الإعدادات</button>
        </nav>
        <div className="sidebar-footer">
          حالة النظام: <strong>{status}</strong>
        </div>
      </aside>

      <main className="content">
        <div className="welcome-card">
          <div className="welcome-icon">🎉</div>
          <h1>أهلاً بيك في كاشير مصر</h1>
          <p>
            نظام نقاط البيع بتاعك شغّال دلوقتي! ده أول تشغيل — المرحلة الجاية
            هنبني قاعدة البيانات وشاشة الأصناف.
          </p>
          <div className="version-badge">نسخة 0.1.0 — المرحلة صفر مكتملة</div>
        </div>
      </main>
    </div>
  )
}

export default App
