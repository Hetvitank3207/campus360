import { useCallback, useMemo, useReducer } from 'react'
import { INITIAL_USERS } from '../data/mockData'
import { AuthContext } from './contexts'

const AUTH_STORAGE_KEY = 'campus360_auth_session'

function loadInitialAuth() {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY)
    if (!raw) return { user: null, token: null }
    const parsed = JSON.parse(raw)
    if (parsed?.user && parsed?.token) {
      return { user: parsed.user, token: parsed.token }
    }
  } catch {
    // Ignore storage errors
  }
  return { user: null, token: null }
}

const savedSession = loadInitialAuth()

const initialState = {
  user: savedSession.user,
  token: savedSession.token,
  isAuthenticated: Boolean(savedSession.user && savedSession.token),
  loading: false,
  error: null,
}

function authReducer(state, action) {
  switch (action.type) {
    case 'AUTH_START':
      return { ...state, loading: true, error: null }
    case 'AUTH_SUCCESS':
      return {
        ...state,
        user: action.payload.user,
        token: action.payload.token,
        isAuthenticated: true,
        loading: false,
        error: null,
      }
    case 'AUTH_ERROR':
      return { ...state, loading: false, error: action.payload }
    case 'AUTH_LOGOUT':
      return {
        user: null,
        token: null,
        isAuthenticated: false,
        loading: false,
        error: null,
      }
    case 'CLEAR_ERROR':
      return { ...state, error: null }
    default:
      return state
  }
}

function persistSession(user, token) {
  try {
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify({ user, token }))
  } catch {
    // Ignore quota errors
  }
}

function clearSession() {
  try {
    localStorage.removeItem(AUTH_STORAGE_KEY)
  } catch {
    // Ignore storage errors
  }
}

export function AuthProvider({ children }) {
  const [state, dispatch] = useReducer(authReducer, initialState)

  const login = useCallback((email, password, knownUsers = INITIAL_USERS) => {
    dispatch({ type: 'AUTH_START' })
    const normalizedEmail = email.trim().toLowerCase()
    const matched = knownUsers.find(
      (u) => u.email.toLowerCase() === normalizedEmail
    )

    if (!matched) {
      dispatch({
        type: 'AUTH_ERROR',
        payload: 'No account found with that email. Use a demo role below or register.',
      })
      return { ok: false }
    }

    if (!matched.isActive) {
      dispatch({
        type: 'AUTH_ERROR',
        payload: 'This account has been deactivated by an administrator.',
      })
      return { ok: false }
    }

    if (!password || password.length < 4) {
      dispatch({
        type: 'AUTH_ERROR',
        payload: 'Password must be at least 4 characters.',
      })
      return { ok: false }
    }

    const token = `mock-jwt-${matched.role}-${Date.now()}`
    persistSession(matched, token)
    dispatch({ type: 'AUTH_SUCCESS', payload: { user: matched, token } })
    return { ok: true, user: matched }
  }, [])

  const loginWithDemoRole = useCallback((role, knownUsers = INITIAL_USERS) => {
    const demoUser = knownUsers.find((u) => u.role === role && u.isActive)
    if (!demoUser) {
      dispatch({ type: 'AUTH_ERROR', payload: `No active demo ${role} available.` })
      return { ok: false }
    }
    const token = `mock-jwt-${demoUser.role}-${Date.now()}`
    persistSession(demoUser, token)
    dispatch({ type: 'AUTH_SUCCESS', payload: { user: demoUser, token } })
    return { ok: true, user: demoUser }
  }, [])

  const register = useCallback(({ name, email, password, role, department }) => {
    dispatch({ type: 'AUTH_START' })
    if (!name.trim() || !email.trim() || password.length < 6) {
      dispatch({
        type: 'AUTH_ERROR',
        payload: 'Provide name, valid email, and a password of at least 6 characters.',
      })
      return { ok: false }
    }
    const newUser = {
      id: `u-${role}-${Date.now()}`,
      name: name.trim(),
      email: email.trim().toLowerCase(),
      role: role || 'student',
      department: department || 'Computer Science',
      isActive: true,
      createdAt: new Date().toISOString(),
    }
    const token = `mock-jwt-${newUser.role}-${Date.now()}`
    persistSession(newUser, token)
    dispatch({ type: 'AUTH_SUCCESS', payload: { user: newUser, token } })
    return { ok: true, user: newUser }
  }, [])

  const logout = useCallback(() => {
    clearSession()
    dispatch({ type: 'AUTH_LOGOUT' })
  }, [])

  const clearError = useCallback(() => {
    dispatch({ type: 'CLEAR_ERROR' })
  }, [])

  const value = useMemo(
    () => ({
      ...state,
      login,
      loginWithDemoRole,
      register,
      logout,
      clearError,
    }),
    [state, login, loginWithDemoRole, register, logout, clearError]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
