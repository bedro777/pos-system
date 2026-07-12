import { useEffect, useRef, useState } from 'react'

// عدّاد رقمي متحرك: بيعدّ من صفر للقيمة المطلوبة بسلاسة (easeOutCubic)
export function useCountUp(target, { duration = 1300, decimals = 0 } = {}) {
  const [value, setValue] = useState(0)
  const rafRef = useRef()

  useEffect(() => {
    const numericTarget = Number(target) || 0
    const start = performance.now()

    const tick = (now) => {
      const progress = Math.min((now - start) / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3) // easeOutCubic
      setValue(numericTarget * eased)
      if (progress < 1) rafRef.current = requestAnimationFrame(tick)
    }

    rafRef.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafRef.current)
  }, [target, duration])

  return Number(value.toFixed(decimals))
}
