import { useEffect, useState } from 'react'
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell
} from 'recharts'
import {
  Wallet,
  ShoppingBag,
  Package,
  Users,
  Receipt,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  ShoppingCart,
  Banknote,
  Smartphone,
  Clock,
  HandCoins,
  Lock,
  Printer
} from 'lucide-react'
import { useCountUp } from '../hooks/useCountUp'
import { fmt } from '../utils/format'
import Modal from '../components/Modal'
import { printDayReport } from '../utils/printDayReport'

// ألوان وأسماء طرق الدفع
const METHOD_STYLE = {
  نقدي: { label: 'نقدي', color: '#6366f1' },
  'فودافون كاش': { label: 'محفظة إلكترونية', color: '#06b6d4' },
  آجل: { label: 'آجل', color: '#8b5cf6' }
}

// عدّاد متحرك بصيغة رقمية منسّقة
function CountUp({ value, decimals = 0, suffix = '' }) {
  const n = useCountUp(value, { decimals })
  return (
    <>
      {fmt(n, decimals)}
      {suffix ? ` ${suffix}` : ''}
    </>
  )
}

// يتابع الوضع الليلي/النهاري عشان ألوان الرسوم تتغير معاه
function useTheme() {
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || 'light')
  useEffect(() => {
    const obs = new MutationObserver(() =>
      setTheme(document.documentElement.dataset.theme || 'light')
    )
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => obs.disconnect()
  }, [])
  return theme
}

function DashboardPage() {
  const [stats, setStats] = useState(null)
  const [reportOpen, setReportOpen] = useState(false)
  const [storeName, setStoreName] = useState('كاشير مصر')
  const dark = useTheme() === 'dark'
  const gridColor = dark ? '#334155' : '#f1f2f9'
  const tooltipStyle = {
    direction: 'rtl',
    borderRadius: 12,
    border: `1px solid ${dark ? '#334155' : '#eef0f7'}`,
    background: dark ? '#1e293b' : '#ffffff',
    color: dark ? '#e2e8f0' : '#1e293b'
  }

  useEffect(() => {
    window.api.dashboard.stats().then(setStats)
    window.api.settings.get().then((s) => setStoreName(s.store_name))
  }, [])

  if (!stats) {
    return (
      <div className="page-scroll">
        <div className="stats-grid">
          {[0, 1, 2, 3].map((i) => (
            <div className="stat-card" key={i}>
              <div className="skeleton" style={{ width: 58, height: 58, borderRadius: 16 }} />
              <div style={{ flex: 1 }}>
                <div className="skeleton" style={{ height: 12, width: '55%', marginBottom: 10 }} />
                <div className="skeleton" style={{ height: 22, width: '80%' }} />
              </div>
            </div>
          ))}
        </div>
        <div className="dash-grid">
          {[0, 1, 2].map((i) => (
            <div className="panel" key={i}>
              <div className="skeleton" style={{ height: 240 }} />
            </div>
          ))}
        </div>
      </div>
    )
  }

  const { today, productsCount, weekSales, topProducts, recentSales, inventory, paymentMethods, todaySummary } = stats
  const paymentData = (paymentMethods || []).map((m) => {
    const st = METHOD_STYLE[m.method] || { label: m.method, color: '#f59e0b' }
    return { name: st.label, value: m.value, color: st.color }
  })
  const paymentTotal = paymentData.reduce((s, p) => s + p.value, 0) || 1
  const trendUp = today.changePct >= 0

  return (
    <div className="page-scroll">
      {/* ===== كروت الإحصائيات ===== */}
      <div className="stats-grid">
        <StatCard delay={0} Icon={Wallet} color="blue" label="مبيعات اليوم">
          <CountUp value={today.totalSales} decimals={2} suffix="ج.م" />
          <TrendPill up={trendUp} pct={today.changePct} note="مقارنة بأمس" />
        </StatCard>

        <StatCard delay={80} Icon={ShoppingBag} color="green" label="عدد العمليات">
          <CountUp value={today.transactions} />
          <span className="stat-trend">
            <span className="muted">فاتورة اليوم</span>
          </span>
        </StatCard>

        <StatCard delay={160} Icon={Package} color="amber" label="إجمالي الأصناف">
          <CountUp value={productsCount} />
          <span className="stat-trend">
            <span className="muted">صنف مسجّل</span>
          </span>
        </StatCard>

        <StatCard delay={240} Icon={Users} color="purple" label="عملاء جدد">
          —
          <span className="stat-trend">
            <span className="muted">تجريبي (قريبًا)</span>
          </span>
        </StatCard>
      </div>

      {/* ===== الصف الأول ===== */}
      <div className="dash-grid">
        <div className="panel animate-in" style={{ animationDelay: '300ms' }}>
          <div className="panel-head">
            <span className="panel-title">
              <span className="live-dot" />
              مبيعات آخر ٧ أيام
            </span>
          </div>
          <div className="chart-box">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={weekSales} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="salesFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#6366f1" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis
                  dataKey="day"
                  reversed
                  tick={{ fontSize: 12, fill: '#94a3b8' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  orientation="right"
                  tick={{ fontSize: 12, fill: '#94a3b8' }}
                  axisLine={false}
                  tickLine={false}
                  width={45}
                />
                <Tooltip formatter={(v) => [`${fmt(v)} ج.م`, 'المبيعات']} contentStyle={tooltipStyle} />
                <Area
                  type="monotone"
                  dataKey="total"
                  stroke="#6366f1"
                  strokeWidth={3}
                  fill="url(#salesFill)"
                  dot={{ r: 3, fill: '#6366f1' }}
                  animationDuration={1400}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="panel animate-in" style={{ animationDelay: '380ms' }}>
          <div className="panel-head">
            <span className="panel-title">طرق الدفع</span>
          </div>
          {paymentData.length === 0 ? (
            <div className="empty-row" style={{ padding: '50px 0' }}>لا توجد مبيعات بعد</div>
          ) : (
          <>
          <div style={{ height: 150 }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={paymentData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={45}
                  outerRadius={70}
                  paddingAngle={3}
                  animationDuration={1200}
                >
                  {paymentData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} stroke="none" />
                  ))}
                </Pie>
                <Tooltip formatter={(v) => `${fmt(v)} ج.م`} contentStyle={tooltipStyle} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="legend">
            {paymentData.map((p) => (
              <div className="legend-item" key={p.name}>
                <span className="legend-dot" style={{ background: p.color }} />
                <span>{p.name}</span>
                <span className="legend-val">{((p.value / paymentTotal) * 100).toFixed(1)}%</span>
              </div>
            ))}
          </div>
          </>
          )}
        </div>

        <div className="panel animate-in" style={{ animationDelay: '460ms' }}>
          <div className="panel-head">
            <span className="panel-title">آخر العمليات</span>
          </div>
          <div className="mini-list">
            {recentSales.length === 0 && <EmptyHint text="لا توجد عمليات بيع بعد" />}
            {recentSales.map((s) => (
              <div className="mini-row" key={s.id}>
                <span className="mini-icon">
                  <Receipt size={17} strokeWidth={1.9} />
                </span>
                <div className="mini-main">
                  <b>فاتورة #{s.id}</b>
                  <small>{s.time}</small>
                </div>
                <span className="mini-amount">{fmt(s.total)} ج.م</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ===== الصف الثاني ===== */}
      <div className="dash-grid-2">
        <div className="panel animate-in" style={{ animationDelay: '540ms' }}>
          <div className="panel-head">
            <span className="panel-title">الأصناف الأكثر مبيعًا</span>
          </div>
          <div className="mini-list">
            {topProducts.length === 0 && <EmptyHint text="لا توجد مبيعات بعد" />}
            {topProducts.map((p, i) => (
              <div className="mini-row" key={i}>
                <span className={`mini-icon rank rank-${i + 1}`}>{i + 1}</span>
                <div className="mini-main">
                  <b>{p.name}</b>
                  <small>{p.sold} مبيعة</small>
                </div>
                <span className="mini-amount" style={{ color: 'var(--text)' }}>
                  {fmt(p.revenue)} ج.م
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="panel animate-in" style={{ animationDelay: '620ms' }}>
          <div className="panel-head">
            <span className="panel-title">ملخص المخزون</span>
          </div>
          <InvRow Icon={CheckCircle2} bg="var(--success-bg)" color="var(--success)" label="متوفر" value={inventory.inStock} pct={pct(inventory.inStock, inventory.total)} />
          <InvRow Icon={AlertTriangle} bg="var(--warning-bg)" color="var(--warning)" label="مخزون منخفض" value={inventory.lowStock} pct={pct(inventory.lowStock, inventory.total)} />
          <InvRow Icon={XCircle} bg="var(--danger-bg)" color="var(--danger)" label="منتهي" value={inventory.outOfStock} pct={pct(inventory.outOfStock, inventory.total)} />
          <div className="summary-row">
            <span className="s-label" style={{ fontWeight: 600 }}>إجمالي الأصناف</span>
            <span className="s-value">{inventory.total}</span>
          </div>
        </div>

        <div className="panel animate-in" style={{ animationDelay: '700ms' }}>
          <div className="panel-head">
            <span className="panel-title">ملخص اليوم</span>
          </div>
          <SumRow Icon={ShoppingCart} color="var(--primary)" bg="var(--blue-bg)" label="إجمالي المبيعات" value={`${fmt(todaySummary.totalSales)} ج.م`} />
          <SumRow Icon={Receipt} color="var(--text-muted)" bg="var(--bg)" label="عدد الفواتير" value={todaySummary.transactions} />
          <SumRow Icon={Banknote} color="var(--success)" bg="var(--success-bg)" label="كاش (نقدي)" value={`${fmt(todaySummary.cash)} ج.م`} />
          <SumRow Icon={Smartphone} color="#0891b2" bg="#cffafe" label="محفظة إلكترونية" value={`${fmt(todaySummary.wallet)} ج.م`} />
          <SumRow Icon={Clock} color="var(--purple)" bg="var(--purple-bg)" label="آجل جديد" value={`${fmt(todaySummary.creditNew)} ج.م`} />
          <SumRow Icon={HandCoins} color="var(--success)" bg="var(--success-bg)" label="سداد ديون" value={`${fmt(todaySummary.debtPayments)} ج.م`} />
          <div className="summary-row">
            <span className="s-label" style={{ fontWeight: 700, color: 'var(--primary)' }}>صافي الكاش في الدرج</span>
            <span className="s-value" style={{ color: 'var(--primary)' }}>{fmt(todaySummary.cashDrawer)} ج.م</span>
          </div>
          <button className="btn-close-day" onClick={() => setReportOpen(true)}>
            <Lock size={16} /> تقفيل الإيراد
          </button>
        </div>
      </div>

      {reportOpen && (
        <DayReportModal
          storeName={storeName}
          summary={todaySummary}
          paymentData={paymentData}
          onClose={() => setReportOpen(false)}
        />
      )}
    </div>
  )
}

// نافذة تقرير تقفيل اليوم
function DayReportModal({ storeName, summary, paymentData, onClose }) {
  const rows = [
    ['عدد الفواتير', summary.transactions, false],
    ['إجمالي المبيعات', `${fmt(summary.totalSales)} ج.م`, false],
    ['كاش (نقدي)', `${fmt(summary.cash)} ج.م`, false],
    ['محفظة إلكترونية', `${fmt(summary.wallet)} ج.م`, false],
    ['آجل جديد', `${fmt(summary.creditNew)} ج.م`, false],
    ['سداد ديون', `${fmt(summary.debtPayments)} ج.م`, false],
    ['صافي الكاش في الدرج', `${fmt(summary.cashDrawer)} ج.م`, true]
  ]
  return (
    <Modal open onClose={onClose} width={420}>
      <div className="inv-modal">
        <div className="invd-head">
          <h3><Lock size={18} /> تقفيل إيراد اليوم — {storeName}</h3>
        </div>
        <div className="report-rows">
          {rows.map(([label, value, strong]) => (
            <div className={`report-row ${strong ? 'strong' : ''}`} key={label}>
              <span>{label}</span>
              <span>{value}</span>
            </div>
          ))}
        </div>
        <div className="invd-actions">
          <button className="btn-secondary" onClick={onClose}>إغلاق</button>
          <button
            className="btn-primary"
            onClick={() =>
              printDayReport({
                storeName,
                summary,
                paymentMethods: paymentData.map((p) => ({ label: p.name, value: p.value }))
              })
            }
          >
            <Printer size={16} /> طباعة التقرير
          </button>
        </div>
      </div>
    </Modal>
  )
}

function StatCard({ Icon, color, label, children, delay = 0 }) {
  return (
    <div className="stat-card animate-in" style={{ animationDelay: `${delay}ms` }}>
      <div className={`stat-icon ${color}`}>
        <Icon size={25} strokeWidth={1.9} />
      </div>
      <div className="stat-info">
        <span className="stat-label">{label}</span>
        <span className="stat-value">{children[0] ?? children}</span>
        {Array.isArray(children) ? children[1] : null}
      </div>
    </div>
  )
}

function TrendPill({ up, pct, note }) {
  return (
    <span className={`stat-trend ${up ? '' : 'down'}`}>
      <span className={`trend-pill ${up ? '' : 'down'}`}>
        {up ? '▲' : '▼'} {Math.abs(pct).toFixed(1)}%
      </span>
      <span className="muted">{note}</span>
    </span>
  )
}

function InvRow({ Icon, bg, color, label, value, pct }) {
  return (
    <div className="summary-row">
      <span className="s-icon" style={{ background: bg, color }}>
        <Icon size={17} strokeWidth={2} />
      </span>
      <span className="s-label">{label}</span>
      <span className="s-value">{value}</span>
      <span className="s-pct" style={{ color }}>{pct}%</span>
    </div>
  )
}

function SumRow({ Icon, bg, color, label, value, muted }) {
  return (
    <div className="summary-row">
      <span className="s-icon" style={{ background: bg, color }}>
        <Icon size={16} strokeWidth={2} />
      </span>
      <span className="s-label">{label}</span>
      <span className="s-value" style={muted ? { color: 'var(--text-muted)', fontWeight: 400, fontSize: 13 } : {}}>
        {value}
      </span>
    </div>
  )
}

function EmptyHint({ text }) {
  return <div style={{ padding: '20px 0', color: 'var(--text-muted)', fontSize: 14, textAlign: 'center' }}>{text}</div>
}

function pct(part, total) {
  if (!total) return '0.0'
  return ((part / total) * 100).toFixed(1)
}

export default DashboardPage
