import { useEffect, useRef, useState } from 'react'
import { ShoppingCart, Lock, LogIn, Zap, Boxes, BarChart3 } from 'lucide-react'
import { ROLE_LABEL } from '../sections'

function LoginScreen({ storeName, onLogin }) {
  const [users, setUsers] = useState([])
  const [selectedId, setSelectedId] = useState(null)
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const passRef = useRef(null)

  useEffect(() => {
    window.api.auth.loginUsers().then((rows) => {
      setUsers(rows)
      if (rows[0]) setSelectedId(rows[0].id)
    })
  }, [])

  function selectUser(id) {
    setSelectedId(id)
    setError('')
    setPassword('')
    setTimeout(() => passRef.current?.focus(), 50)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    if (!selectedId) return
    setLoading(true)
    const user = await window.api.auth.login(Number(selectedId), password)
    setLoading(false)
    if (user) {
      onLogin(user)
    } else {
      setError('كلمة المرور غير صحيحة')
      setPassword('')
      passRef.current?.focus()
    }
  }

  return (
    <div className="login-split">
      {/* الجانب المميّز (كحلي) */}
      <div className="login-brand">
        <div className="lb-blob lb-blob-1" />
        <div className="lb-blob lb-blob-2" />
        <div className="lb-content">
          <div className="lb-logo">
            <ShoppingCart size={30} strokeWidth={2.2} />
          </div>
          <h1>{storeName || 'كاشير مصر'}</h1>
          <p>نظام نقاط البيع المتكامل لإدارة محلك</p>
          <ul className="lb-features">
            <li>
              <span className="lbf-ico"><Zap size={17} /></span> مبيعات سريعة بالباركود
            </li>
            <li>
              <span className="lbf-ico"><Boxes size={17} /></span> إدارة كاملة للمخزون
            </li>
            <li>
              <span className="lbf-ico"><BarChart3 size={17} /></span> تقارير لحظية للمبيعات
            </li>
          </ul>
        </div>
      </div>

      {/* جانب الفورم */}
      <div className="login-form-side">
        <form className="login-form" onSubmit={handleSubmit}>
          <h2 className="lf-title">أهلاً بيك 👋</h2>
          <p className="lf-sub">اختر حسابك وسجّل الدخول</p>

          <span className="login-label">المستخدم</span>
          <div className="user-tiles">
            {users.map((u) => (
              <button
                type="button"
                key={u.id}
                className={`user-tile ${selectedId === u.id ? 'sel' : ''}`}
                onClick={() => selectUser(u.id)}
              >
                <span className={`ut-avatar ${u.role}`}>{u.name.charAt(0)}</span>
                <span className="ut-text">
                  <span className="ut-name">{u.name}</span>
                  <span className="ut-role">{ROLE_LABEL[u.role] || u.role}</span>
                </span>
              </button>
            ))}
          </div>

          <span className="login-label">كلمة المرور</span>
          <div className="login-input-wrap">
            <Lock size={17} className="login-input-ico" />
            <input
              ref={passRef}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••"
              autoFocus
            />
          </div>

          {error && <div className="login-error">{error}</div>}

          <button type="submit" className="login-btn" disabled={loading || !selectedId}>
            <LogIn size={18} strokeWidth={2} />
            {loading ? 'جاري الدخول...' : 'تسجيل الدخول'}
          </button>

          <div className="login-hint">أول دخول: المستخدم «مدير» وكلمة المرور «admin»</div>
        </form>
      </div>
    </div>
  )
}

export default LoginScreen
