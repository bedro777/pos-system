import { useEffect, useRef, useState } from 'react'
import { ShoppingCart, Lock, LogIn, ChevronDown } from 'lucide-react'
import { ROLE_LABEL } from '../sections'

function LoginScreen({ storeName, onLogin }) {
  const [users, setUsers] = useState([])
  const [userId, setUserId] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const passRef = useRef(null)

  useEffect(() => {
    window.api.auth.loginUsers().then((rows) => {
      setUsers(rows)
      if (rows[0]) setUserId(String(rows[0].id))
    })
  }, [])

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    if (!userId) return
    setLoading(true)
    const user = await window.api.auth.login(Number(userId), password)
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
    <div className="login-screen">
      <form className="login-card" onSubmit={handleSubmit}>
        <div className="login-logo">
          <ShoppingCart size={30} strokeWidth={2.2} />
        </div>
        <h1 className="login-store">{storeName || 'كاشير مصر'}</h1>
        <p className="login-sub">سجّل دخولك للمتابعة</p>

        <label className="login-label">المستخدم</label>
        <div className="login-select-wrap">
          <select value={userId} onChange={(e) => setUserId(e.target.value)} className="login-select">
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name} — {ROLE_LABEL[u.role] || u.role}
              </option>
            ))}
          </select>
          <ChevronDown size={18} className="login-select-ico" />
        </div>

        <label className="login-label">كلمة المرور</label>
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

        <button type="submit" className="login-btn" disabled={loading}>
          <LogIn size={18} strokeWidth={2} />
          {loading ? 'جاري الدخول...' : 'تسجيل الدخول'}
        </button>

        <div className="login-hint">أول دخول: المستخدم «مدير» وكلمة المرور «admin»</div>
      </form>
    </div>
  )
}

export default LoginScreen
