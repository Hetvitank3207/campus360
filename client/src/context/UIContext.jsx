import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react'
import { UIContext } from './contexts'

function getInitialTheme() {
  try {
    const stored = localStorage.getItem('campus360_theme')
    if (stored === 'light' || stored === 'dark') return stored
    if (window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
      return 'dark'
    }
  } catch {
    // Default light
  }
  return 'light'
}

export function UIProvider({ children }) {
  const [theme, setTheme] = useState(getInitialTheme)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [toasts, setToasts] = useState([])

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    try {
      localStorage.setItem('campus360_theme', theme)
    } catch {
      // Ignore storage error
    }
  }, [theme])

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))
  }, [])

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const addToast = useCallback(
    (message, variant = 'primary') => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
      setToasts((prev) => [...prev, { id, message, variant }])
      window.setTimeout(() => {
        removeToast(id)
      }, 4200)
    },
    [removeToast]
  )

  const value = useMemo(
    () => ({
      theme,
      toggleTheme,
      sidebarOpen,
      setSidebarOpen,
      toasts,
      addToast,
      removeToast,
    }),
    [theme, toggleTheme, sidebarOpen, toasts, addToast, removeToast]
  )

  return <UIContext.Provider value={value}>{children}</UIContext.Provider>
}
