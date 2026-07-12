import { useEffect, useRef, useState } from 'react'
import {
  ShoppingCart,
  User,
  Lock,
  Eye,
  EyeOff,
  ArrowLeft,
  ScanLine,
  ShieldCheck,
  Zap,
  TrendingUp,
  ChevronDown
} from 'lucide-react'
import { ROLE_LABEL } from '../sections'
import { useToast } from '../hooks/useToast'
import Toast from '../components/Toast'

function LoginScreen({ storeName, onLogin }) {
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [remember, setRemember] = useState(true)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [users, setUsers] = useState([])
  const [dropOpen, setDropOpen] = useState(false)
  const { toast, showToast } = useToast()
  const nameRef = useRef(null)
  const passRef = useRef(null)

  useEffect(() => {
    window.api.auth.loginUsers().then(setUsers)
    const last = localStorage.getItem('pos_last_user')
    if (last) setName(last)
    nameRef.current?.focus()
  }, [])

  const userMatches = users.filter((u) => !name.trim() || u.name.includes(name.trim()))

  function pickUser(u) {
    setName(u.name)
    setDropOpen(false)
    setError('')
    setTimeout(() => passRef.current?.focus(), 30)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    if (!name.trim()) {
      setError('اكتب اسم المستخدم')
      return
    }
    setLoading(true)
    const user = await window.api.auth.loginByName(name.trim(), password)
    setLoading(false)
    if (user) {
      if (remember) localStorage.setItem('pos_last_user', name.trim())
      else localStorage.removeItem('pos_last_user')
      onLogin(user)
    } else {
      setError('اسم المستخدم أو كلمة المرور غير صحيحة')
      setPassword('')
    }
  }

  return (
    <div className="login-page">
      <div className="login-card">
        {/* ===== اللوحة الكحلي ===== */}
        <div className="login-brand">
          <div className="lb-dots" />
          <div className="lb-glow lb-glow-1" />
          <div className="lb-glow lb-glow-2" />

          <div className="lb-top">
            <div className="lb-logo">
              <ShoppingCart size={24} strokeWidth={2.3} />
            </div>
            <div className="lb-brand-text">
              <b>{storeName || 'كاشير مصر'}</b>
              <span>نقطة بيع</span>
            </div>
          </div>

          <div className="lb-welcome">
            <h1>أهلاً بك مجددًا!</h1>
            <p>سجّل الدخول للمتابعة وإدارة مبيعاتك بسهولة وأمان تام</p>
          </div>

          <PosIllustration />

          <div className="lb-features">
            <div className="lbf">
              <ShieldCheck size={22} strokeWidth={1.8} />
              <b>أمان عالي</b>
              <span>حماية بياناتك</span>
            </div>
            <div className="lbf">
              <Zap size={22} strokeWidth={1.8} />
              <b>أداء سريع</b>
              <span>تجربة سلسة</span>
            </div>
            <div className="lbf">
              <TrendingUp size={22} strokeWidth={1.8} />
              <b>تقارير دقيقة</b>
              <span>إحصائيات لحظية</span>
            </div>
          </div>
        </div>

        {/* ===== الفورم ===== */}
        <div className="login-form-side">
          <form className="login-form" onSubmit={handleSubmit}>
            <div className="lf-head">
              <div>
                <h2>تسجيل الدخول</h2>
                <p>يرجى إدخال بياناتك لتسجيل الدخول</p>
              </div>
              <span className="lf-lock">
                <Lock size={20} strokeWidth={2} />
              </span>
            </div>

            <label className="fld-label">اسم المستخدم</label>
            <div className="fld">
              <User size={18} className="fld-ico" />
              <input
                ref={nameRef}
                value={name}
                onChange={(e) => {
                  setName(e.target.value)
                  setDropOpen(true)
                }}
                onFocus={() => setDropOpen(true)}
                onBlur={() => setTimeout(() => setDropOpen(false), 150)}
                placeholder="أدخل اسم المستخدم أو اختر"
              />
              <button
                type="button"
                className="fld-eye fld-chevron"
                tabIndex={-1}
                onClick={() => setDropOpen((o) => !o)}
              >
                <ChevronDown size={18} />
              </button>
              {dropOpen && userMatches.length > 0 && (
                <div className="user-dropdown">
                  {userMatches.map((u) => (
                    <button
                      type="button"
                      key={u.id}
                      className="ud-item"
                      onMouseDown={() => pickUser(u)}
                    >
                      <span className={`ud-avatar ${u.role}`}>{u.name.charAt(0)}</span>
                      <span className="ud-text">
                        <span className="ud-name">{u.name}</span>
                        <span className="ud-role">{ROLE_LABEL[u.role] || u.role}</span>
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <label className="fld-label">كلمة المرور</label>
            <div className="fld">
              <Lock size={18} className="fld-ico" />
              <input
                ref={passRef}
                type={showPass ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="أدخل كلمة المرور"
              />
              <button type="button" className="fld-eye" onClick={() => setShowPass((s) => !s)}>
                {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            <div className="lf-row">
              <label className="lf-remember">
                <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
                <span>تذكرني</span>
              </label>
              <button
                type="button"
                className="lf-forgot"
                onClick={() => showToast('راجع مدير النظام لإعادة تعيين كلمة المرور', 'info')}
              >
                نسيت كلمة المرور؟
              </button>
            </div>

            {error && <div className="login-error">{error}</div>}

            <button type="submit" className="login-btn" disabled={loading}>
              <ArrowLeft size={18} strokeWidth={2.2} />
              {loading ? 'جاري الدخول...' : 'تسجيل الدخول'}
            </button>

            <div className="lf-or"><span>أو</span></div>

            <button
              type="button"
              className="login-alt"
              onClick={() => showToast('الدخول السريع بالباركود قريبًا', 'info')}
            >
              <ScanLine size={18} /> دخول سريع بالباركود
            </button>

            <div className="lf-footer">
              <div>جميع الحقوق محفوظة © 2025</div>
              <div>نظام إدارة نقطة البيع — {storeName || 'كاشير مصر'}</div>
            </div>
          </form>
        </div>
      </div>
      <Toast toast={toast} />
    </div>
  )
}

// رسمة كاشير مبسّطة (SVG)
function PosIllustration() {
  return (
    <div className="lb-illus">
      <svg viewBox="0 0 240 180" fill="none" xmlns="http://www.w3.org/2000/svg">
        {/* دوائر خلفية */}
        <circle cx="120" cy="88" r="80" stroke="rgba(255,255,255,0.06)" strokeWidth="2" />
        <circle cx="120" cy="88" r="58" stroke="rgba(255,255,255,0.08)" strokeWidth="2" />

        {/* شاشة الكاشير */}
        <rect x="66" y="34" width="108" height="74" rx="8" fill="#2b2f57" stroke="rgba(255,255,255,0.12)" />
        <rect x="74" y="42" width="92" height="58" rx="5" fill="#1b1f3d" />
        {/* تايلات التطبيق */}
        {[0, 1, 2, 3].map((c) =>
          [0, 1].map((r) => (
            <rect
              key={`${c}-${r}`}
              x={80 + c * 20}
              y={48 + r * 24}
              width="15"
              height="17"
              rx="3.5"
              fill={c === 1 && r === 0 ? '#6366f1' : 'rgba(99,102,241,0.28)'}
            />
          ))
        )}
        {/* القاعدة */}
        <rect x="112" y="108" width="16" height="20" fill="#242849" />
        <rect x="88" y="126" width="64" height="9" rx="4" fill="#2b2f57" />

        {/* طابعة الإيصال */}
        <rect x="150" y="120" width="52" height="34" rx="6" fill="#242849" stroke="rgba(255,255,255,0.1)" />
        <rect x="160" y="96" width="32" height="30" rx="3" fill="#f8fafc" />
        <rect x="164" y="102" width="24" height="2.5" rx="1.2" fill="#cbd5e1" />
        <rect x="164" y="108" width="24" height="2.5" rx="1.2" fill="#cbd5e1" />
        <rect x="164" y="114" width="16" height="2.5" rx="1.2" fill="#cbd5e1" />
        <rect x="158" y="132" width="36" height="4" rx="2" fill="#6366f1" />
      </svg>
    </div>
  )
}

export default LoginScreen
