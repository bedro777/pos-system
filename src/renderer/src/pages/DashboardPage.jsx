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
  Landmark,
  ShoppingCart,
  TrendingDown
} from 'lucide-react'
import { useCountUp } from '../hooks/useCountUp'

const fmt = (n, d = 2) =>
  Number(n || 0).toLocaleString('ar-EG', { minimumFractionDigits: d, maximumFractionDigits: d })

// بيانات تجريبية لطرق الدفع (لسه مابنسجلش طريقة الدفع في الفواتير)
const paymentData = [
  { name: 'نقدي', value: 4250, color: '#6366f1' },
  { name: 'فيزا', value: 2850, color: '#8b5cf6' },
  { name: 'محفظة إلكترونية', value: 1150, color: '#06b6d4' },
  { name: 'أخرى', value: 290, color: '#f59e0b' }
]

// عدّاد متحرك بصيغة رقمية منسّقة
function CountUp({ value, decimals = 0, suffix = '' }) {
  const n = useCountUp(value, { decimals })
  return (
    <>
      {n.toLocaleString('ar-EG', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}
      {suffix ? ` ${suffix}` : ''}
    </>
  )
}

function DashboardPage() {
  const [stats, setStats] = useState(null)

  useEffect(() => {
    window.api.dashboard.stats().then(setStats)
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

  const { today, productsCount, weekSales, topProducts, recentSales, inventory } = stats
  const paymentTotal = paymentData.reduce((s, p) => s + p.value, 0)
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
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f2f9" vertical={false} />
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
                <Tooltip
                  formatter={(v) => [`${fmt(v)} ج.م`, 'المبيعات']}
                  contentStyle={{ direction: 'rtl', borderRadius: 12, border: '1px solid #eef0f7' }}
                />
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
            <span style={{ color: '#c7cbe0', fontSize: 12 }}>تجريبي</span>
          </div>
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
                <Tooltip
                  formatter={(v) => `${fmt(v)} ج.م`}
                  contentStyle={{ direction: 'rtl', borderRadius: 12, border: '1px solid #eef0f7' }}
                />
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
          <SumRow Icon={Landmark} color="var(--primary)" bg="var(--blue-bg)" label="رصيد افتتاحي" value="تجريبي" muted />
          <SumRow Icon={ShoppingCart} color="var(--success)" bg="var(--success-bg)" label="إجمالي المبيعات" value={`${fmt(today.totalSales)} ج.م`} />
          <SumRow Icon={TrendingDown} color="var(--danger)" bg="var(--danger-bg)" label="المصروفات" value="تجريبي" muted />
          <div className="summary-row">
            <span className="s-label" style={{ fontWeight: 600, color: 'var(--primary)' }}>صافي اليوم</span>
            <span className="s-value" style={{ color: 'var(--primary)' }}>{fmt(today.totalSales)} ج.م</span>
          </div>
        </div>
      </div>
    </div>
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
