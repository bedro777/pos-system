import { useEffect, useState } from 'react'
import { Users, Store, Plus, Pencil, Trash2, Save, ShieldCheck, DatabaseBackup, Download, Upload } from 'lucide-react'
import { SECTIONS, PERMISSION_SECTIONS, ROLE_LABEL } from '../sections'
import { useToast } from '../hooks/useToast'
import Toast from '../components/Toast'
import ConfirmDialog from '../components/ConfirmDialog'

const emptyUser = { id: null, name: '', role: 'cashier', password: '', permissions: ['cashier'] }

function SettingsPage({ currentUser, onSettingsChange }) {
  const [tab, setTab] = useState('users')
  const { toast, showToast } = useToast()

  return (
    <div className="page-scroll">
      <h1 className="page-title">
        <Store size={22} strokeWidth={2} /> الإعدادات
      </h1>

      <div className="tabs">
        <button className={`tab ${tab === 'users' ? 'active' : ''}`} onClick={() => setTab('users')}>
          <Users size={17} /> المستخدمين
        </button>
        <button className={`tab ${tab === 'store' ? 'active' : ''}`} onClick={() => setTab('store')}>
          <Store size={17} /> بيانات المحل
        </button>
        <button className={`tab ${tab === 'backup' ? 'active' : ''}`} onClick={() => setTab('backup')}>
          <DatabaseBackup size={17} /> النسخ الاحتياطي
        </button>
      </div>

      {tab === 'users' && <UsersTab currentUser={currentUser} showToast={showToast} />}
      {tab === 'store' && <StoreTab showToast={showToast} onSettingsChange={onSettingsChange} />}
      {tab === 'backup' && <BackupTab showToast={showToast} />}

      <Toast toast={toast} />
    </div>
  )
}

function UsersTab({ currentUser, showToast }) {
  const [users, setUsers] = useState([])
  const [form, setForm] = useState(emptyUser)
  const [confirmDel, setConfirmDel] = useState(null)

  async function load() {
    setUsers(await window.api.users.list())
  }
  useEffect(() => {
    load()
  }, [])

  function set(field, value) {
    setForm((f) => ({ ...f, [field]: value }))
  }

  function togglePerm(key) {
    setForm((f) => ({
      ...f,
      permissions: f.permissions.includes(key)
        ? f.permissions.filter((p) => p !== key)
        : [...f.permissions, key]
    }))
  }

  function editUser(u) {
    setForm({ id: u.id, name: u.name, role: u.role, password: '', permissions: u.permissions })
  }

  async function save(e) {
    e.preventDefault()
    if (!form.name.trim()) return showToast('الاسم مطلوب', 'error')
    if (!form.id && !form.password) return showToast('كلمة المرور مطلوبة', 'error')
    try {
      const payload = {
        name: form.name,
        role: form.role,
        password: form.password,
        permissions: form.permissions
      }
      if (form.id) {
        await window.api.users.update(form.id, payload)
        showToast('تم حفظ التعديل', 'success')
      } else {
        await window.api.users.create(payload)
        showToast('تمت إضافة المستخدم', 'success')
      }
      setForm(emptyUser)
      await load()
    } catch (err) {
      showToast('حصل خطأ أثناء الحفظ', 'error')
    }
  }

  async function doDelete() {
    try {
      await window.api.users.delete(confirmDel.id)
      showToast('تم حذف المستخدم', 'success')
    } catch (err) {
      showToast('لا يمكن حذف آخر مدير', 'error')
    }
    setConfirmDel(null)
    await load()
  }

  const isManager = form.role === 'manager'

  return (
    <div className="settings-grid">
      {/* الفورم */}
      <form className="panel user-form" onSubmit={save}>
        <div className="panel-title" style={{ marginBottom: 16 }}>
          {form.id ? 'تعديل مستخدم' : 'إضافة مستخدم جديد'}
        </div>

        <div className="field">
          <label>الاسم</label>
          <input value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="اسم المستخدم" />
        </div>

        <div className="field">
          <label>الوظيفة</label>
          <select value={form.role} onChange={(e) => set('role', e.target.value)} className="select-field">
            <option value="cashier">كاشير</option>
            <option value="manager">مدير</option>
          </select>
        </div>

        <div className="field">
          <label>كلمة المرور {form.id && <span className="muted-hint">(اتركها فارغة لعدم التغيير)</span>}</label>
          <input
            type="password"
            value={form.password}
            onChange={(e) => set('password', e.target.value)}
            placeholder="••••••"
          />
        </div>

        <div className="field">
          <label>الصلاحيات (الأقسام المسموح بها)</label>
          {isManager && <div className="perm-note"><ShieldCheck size={15} /> المدير عنده كل الصلاحيات تلقائيًا</div>}
          <div className="perm-list">
            {PERMISSION_SECTIONS.map((key) => {
              const S = SECTIONS[key]
              const checked = isManager || form.permissions.includes(key)
              return (
                <label key={key} className={`perm-item ${checked ? 'on' : ''} ${isManager ? 'locked' : ''}`}>
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={isManager}
                    onChange={() => togglePerm(key)}
                  />
                  <S.Icon size={16} />
                  <span>{S.label}</span>
                </label>
              )
            })}
          </div>
        </div>

        <div className="form-actions">
          <button type="submit" className="btn-primary">
            <Save size={16} /> {form.id ? 'حفظ' : 'إضافة'}
          </button>
          {form.id && (
            <button type="button" className="btn-secondary" onClick={() => setForm(emptyUser)}>
              إلغاء
            </button>
          )}
        </div>
      </form>

      {/* القائمة */}
      <div className="panel">
        <div className="panel-title" style={{ marginBottom: 16 }}>المستخدمين ({users.length})</div>
        <div className="mini-list">
          {users.map((u) => (
            <div className="user-row" key={u.id}>
              <span className={`user-badge ${u.role}`}>{ROLE_LABEL[u.role]}</span>
              <div className="user-info">
                <b>{u.name}</b>
                <small>
                  {u.role === 'manager' ? 'كل الصلاحيات' : `${u.permissions.length} صلاحيات`}
                  {u.id === currentUser.id && ' • أنت'}
                </small>
              </div>
              <div className="row-actions">
                <button className="act-edit" onClick={() => editUser(u)}>
                  <Pencil size={15} />
                </button>
                <button
                  className="act-del"
                  disabled={u.id === currentUser.id}
                  onClick={() => setConfirmDel(u)}
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <ConfirmDialog
        open={!!confirmDel}
        danger
        title="حذف المستخدم"
        message={confirmDel ? `هل أنت متأكد من حذف "${confirmDel.name}"؟` : ''}
        confirmText="حذف"
        onConfirm={doDelete}
        onCancel={() => setConfirmDel(null)}
      />
    </div>
  )
}

function StoreTab({ showToast, onSettingsChange }) {
  const [storeName, setStoreName] = useState('')
  const [phone, setPhone] = useState('')
  const [silentPrint, setSilentPrint] = useState(localStorage.getItem('pos_silent_print') === '1')

  useEffect(() => {
    window.api.settings.get().then((s) => {
      setStoreName(s.store_name)
      setPhone(s.phone)
    })
  }, [])

  function toggleSilent(on) {
    setSilentPrint(on)
    localStorage.setItem('pos_silent_print', on ? '1' : '0')
  }

  async function save(e) {
    e.preventDefault()
    if (!storeName.trim()) return showToast('اسم المحل مطلوب', 'error')
    await window.api.settings.update({ storeName, phone })
    showToast('تم حفظ بيانات المحل', 'success')
    onSettingsChange?.()
  }

  return (
    <form className="panel store-form" onSubmit={save}>
      <div className="panel-title" style={{ marginBottom: 16 }}>بيانات المحل</div>
      <div className="field">
        <label>اسم السوبر ماركت</label>
        <input value={storeName} onChange={(e) => setStoreName(e.target.value)} placeholder="مثال: سوبر ماركت النور" />
        <span className="muted-hint">هيظهر في الشريط الجانبي وفي الفواتير</span>
      </div>
      <div className="field">
        <label>رقم الموبايل</label>
        <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="01xxxxxxxxx" inputMode="tel" />
      </div>

      <label className="toggle-row" style={{ marginBottom: 6 }}>
        <input type="checkbox" checked={silentPrint} onChange={(e) => toggleSilent(e.target.checked)} />
        <span>طباعة الإيصال مباشرة بدون نافذة (طباعة صامتة)</span>
      </label>
      <span className="muted-hint" style={{ display: 'block', marginBottom: 16 }}>
        فعّلها لما تكون الطابعة الحرارية هي الافتراضية — الإيصال يتطبع فورًا من غير نافذة تأكيد.
      </span>

      <div className="form-actions">
        <button type="submit" className="btn-primary">
          <Save size={16} /> حفظ
        </button>
      </div>
    </form>
  )
}

function BackupTab({ showToast }) {
  const [busy, setBusy] = useState(false)
  const [confirmRestore, setConfirmRestore] = useState(false)

  async function doBackup() {
    setBusy(true)
    try {
      const res = await window.api.backup.now()
      if (res.ok) showToast('تم حفظ النسخة الاحتياطية', 'success')
    } catch {
      showToast('حصل خطأ أثناء النسخ', 'error')
    }
    setBusy(false)
  }

  async function doRestore() {
    setConfirmRestore(false)
    // البرنامج هيعيد التشغيل تلقائيًا بعد الاسترجاع
    await window.api.backup.restore()
  }

  return (
    <div className="panel" style={{ maxWidth: 620 }}>
      <div className="panel-title" style={{ marginBottom: 8 }}>النسخ الاحتياطي</div>
      <p className="muted-hint" style={{ marginBottom: 20, lineHeight: 1.8 }}>
        احفظ نسخة من كل بيانات البرنامج (المنتجات، الفواتير، الديون...) على فلاشة أو أي مكان.
        وكمان البرنامج بياخد <b>نسخة تلقائية كل ما تقفله</b>.
      </p>

      <div className="backup-actions">
        <button className="backup-btn" disabled={busy} onClick={doBackup}>
          <Download size={20} />
          <div>
            <b>نسخة احتياطية الآن</b>
            <span>تختار مكان الحفظ (فلاشة مثلاً)</span>
          </div>
        </button>

        <button className="backup-btn danger" onClick={() => setConfirmRestore(true)}>
          <Upload size={20} />
          <div>
            <b>استرجاع نسخة</b>
            <span>يستبدل البيانات الحالية ويعيد التشغيل</span>
          </div>
        </button>
      </div>

      <ConfirmDialog
        open={confirmRestore}
        danger
        title="استرجاع نسخة احتياطية"
        message="ده هيستبدل كل البيانات الحالية بالنسخة اللي هتختارها، والبرنامج هيعيد التشغيل. متأكد؟"
        confirmText="اختيار النسخة"
        onConfirm={doRestore}
        onCancel={() => setConfirmRestore(false)}
      />
    </div>
  )
}

export default SettingsPage
