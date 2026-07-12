// تنسيق موحّد للأرقام في كل البرنامج — أرقام إنجليزية مع فاصلة آلاف
export const fmt = (n, decimals = 2) =>
  Number(n || 0).toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  })

// عدد صحيح بفاصلة آلاف (بدون كسور)
export const fmtInt = (n) => fmt(n, 0)
