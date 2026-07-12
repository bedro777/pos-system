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

const fmt = (n) => Number(n || 0).toLocaleString('ar-EG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

// بيانات تجريبية لطرق الدفع (لسه مابنسجلش طريقة الدفع في الفواتير)
const paymentData = [
  { name: 'نقدي', value: 4250, color: '#3b82f6' },
  { name: 'فيزا', value: 2850, color: '#16a34a' },
  { name: 'محفظة إلكترونية', value: 1150, color: '#f59e0b' },
  { name: 'أخرى', value: 290, color: '#7c3aed' }
]

function DashboardPage() {
  const [stats, setStats] = useState(null)

  useEffect(() => {
    window.api.dashboard.stats().then(setStats)
  }, [])

  if (!stats) {
    return <div className="page-scroll">جاري تحميل البيانات...</div>
  }

  const { today, productsCount, weekSales, topProducts, recentSales, inventory } = stats
  const paymentTotal = paymentData.reduce((s, p) => s + p.value, 0)
  const trendUp = today.changePct >= 0

  return (
    <div className="page-scroll">
      {/* ===== كروت الإحصائيات ===== */}
      <div className="stats-grid">
        <StatCard
          icon="💰"
          color="blue"
          label="مبيعات اليوم"
          value={`${fmt(today.totalSales)} ج.م`}
          trend={`${trendUp ? '▲' : '▼'} ${Math.abs(today.changePct).toFixed(1)}%`}
          trendNote="مقارنة بأمس"
        />
        <StatCard
          icon="🛍️"
          color="green"
          label="عدد العمليات"
          value={today.transactions}
          trendNote="فاتورة اليوم"
        />
        <StatCard
          icon="📦"
          color="amber"
          label="إجمالي الأصناف"
          value={productsCount}
          trendNote="صنف مسجّل"
        />
        <StatCard
          icon="👥"
          color="purple"
          label="عملاء جدد"
          value="—"
          trendNote="تجريبي (قريبًا)"
        />
      </div>

      {/* ===== الصف الأول: مبيعات + طرق الدفع + آخر العمليات ===== */}
      <div className="dash-grid">
        {/* رسم المبيعات */}
        <div className="panel">
          <div className="panel-head">
            <span className="panel-title">مبيعات آخر ٧ أيام</span>
          </div>
          <div className="chart-box">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={weekSales} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="salesFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#3b82f6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#eef1f7" vertical={false} />
                <XAxis
                  dataKey="day"
                  reversed
                  tick={{ fontSize: 12, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  orientation="right"
                  tick={{ fontSize: 12, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                  width={45}
                />
                <Tooltip
                  formatter={(v) => [`${fmt(v)} ج.م`, 'المبيعات']}
                  contentStyle={{ direction: 'rtl', borderRadius: 10, border: '1px solid #e8ecf4' }}
                />
                <Area
                  type="monotone"
                  dataKey="total"
                  stroke="#3b82f6"
                  strokeWidth={2.5}
                  fill="url(#salesFill)"
                  dot={{ r: 3, fill: '#3b82f6' }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* طرق الدفع */}
        <div className="panel">
          <div className="panel-head">
            <span className="panel-title">طرق الدفع</span>
            <span className="panel-link" style={{ color: '#94a3b8', cursor: 'default' }}>
              تجريبي
            </span>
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
                  paddingAngle={2}
                >
                  {paymentData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(v) => `${fmt(v)} ج.م`}
                  contentStyle={{ direction: 'rtl', borderRadius: 10, border: '1px solid #e8ecf4' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="legend">
            {paymentData.map((p) => (
              <div className="legend-item" key={p.name}>
                <span className="legend-dot" style={{ background: p.color }} />
                <span>{p.name}</span>
                <span className="legend-val">
                  {((p.value / paymentTotal) * 100).toFixed(1)}%
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* آخر العمليات */}
        <div className="panel">
          <div className="panel-head">
            <span className="panel-title">آخر العمليات</span>
          </div>
          <div className="mini-list">
            {recentSales.length === 0 && <EmptyHint text="لا توجد عمليات بيع بعد" />}
            {recentSales.map((s) => (
              <div className="mini-row" key={s.id}>
                <span className="mini-icon">🧾</span>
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

      {/* ===== الصف الثاني: الأكثر مبيعًا + المخزون + ملخص اليوم ===== */}
      <div className="dash-grid-2">
        {/* الأكثر مبيعًا */}
        <div className="panel">
          <div className="panel-head">
            <span className="panel-title">الأصناف الأكثر مبيعًا</span>
          </div>
          <div className="mini-list">
            {topProducts.length === 0 && <EmptyHint text="لا توجد مبيعات بعد" />}
            {topProducts.map((p, i) => (
              <div className="mini-row" key={i}>
                <span className="mini-icon">{['🥇', '🥈', '🥉', '🔹', '🔹'][i]}</span>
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

        {/* ملخص المخزون */}
        <div className="panel">
          <div className="panel-head">
            <span className="panel-title">ملخص المخزون</span>
          </div>
          <InvRow icon="✅" bg="var(--success-bg)" color="var(--success)" label="متوفر" value={inventory.inStock} pct={pct(inventory.inStock, inventory.total)} />
          <InvRow icon="⚠️" bg="var(--warning-bg)" color="var(--warning)" label="مخزون منخفض" value={inventory.lowStock} pct={pct(inventory.lowStock, inventory.total)} />
          <InvRow icon="❌" bg="var(--danger-bg)" color="var(--danger)" label="منتهي" value={inventory.outOfStock} pct={pct(inventory.outOfStock, inventory.total)} />
          <div className="summary-row">
            <span className="s-label" style={{ fontWeight: 600 }}>إجمالي الأصناف</span>
            <span className="s-value">{inventory.total}</span>
          </div>
        </div>

        {/* ملخص اليوم */}
        <div className="panel">
          <div className="panel-head">
            <span className="panel-title">ملخص اليوم</span>
          </div>
          <SumRow icon="🏦" bg="var(--blue-bg)" label="رصيد افتتاحي" value="تجريبي" muted />
          <SumRow icon="🛒" bg="var(--success-bg)" label="إجمالي المبيعات" value={`${fmt(today.totalSales)} ج.م`} />
          <SumRow icon="💸" bg="var(--danger-bg)" label="المصروفات" value="تجريبي" muted />
          <div className="summary-row">
            <span className="s-label" style={{ fontWeight: 600, color: 'var(--primary)' }}>
              صافي اليوم
            </span>
            <span className="s-value" style={{ color: 'var(--primary)' }}>
              {fmt(today.totalSales)} ج.م
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}

function StatCard({ icon, color, label, value, trend, trendNote }) {
  return (
    <div className="stat-card">
      <div className={`stat-icon ${color}`}>{icon}</div>
      <div className="stat-info">
        <span className="stat-label">{label}</span>
        <span className="stat-value">{value}</span>
        <span className="stat-trend">
          {trend && <span>{trend}</span>}
          <span className="muted">{trendNote}</span>
        </span>
      </div>
    </div>
  )
}

function InvRow({ icon, bg, color, label, value, pct }) {
  return (
    <div className="summary-row">
      <span className="s-icon" style={{ background: bg }}>
        {icon}
      </span>
      <span className="s-label">{label}</span>
      <span className="s-value">{value}</span>
      <span className="s-pct" style={{ color }}>
        {pct}%
      </span>
    </div>
  )
}

function SumRow({ icon, bg, label, value, muted }) {
  return (
    <div className="summary-row">
      <span className="s-icon" style={{ background: bg }}>
        {icon}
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
