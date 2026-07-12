import { useCallback, useRef, useState } from 'react'

// نظام إشعارات بسيط: showToast(text, type) و toast للعرض
export function useToast() {
  const [toast, setToast] = useState(null)
  const timer = useRef()

  const showToast = useCallback((text, type = 'info') => {
    clearTimeout(timer.current)
    setToast({ text, type, id: Date.now() })
    timer.current = setTimeout(() => setToast(null), 2600)
  }, [])

  return { toast, showToast }
}
