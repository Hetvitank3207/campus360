import { useCallback, useEffect, useMemo, useReducer } from 'react'
import { authApi } from '../services/api'
import { AuthContext } from './contexts'

const AUTH_STORAGE_KEY = 'campus360_auth_session'

const DEMO_CREDENTIALS = {
  student: { email: 'aarav.student@campus360.edu', password: 'Password123!' },
  faculty: { email: 'kavita.faculty@campus360.edu', password: 'Password123!' },
  admin: { email: 'admin@campus360.edu', password: 'Password123!' },
}

function normalizeUser(user) {
  if (!user) return null
  return {
    ...user,
    id: user.id || user._id,
  }
}

function loadInitialAuth() {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY)
    if (!raw) return { user: null, token: null }
    const parsed = JSON.parse(raw)
    if (parsed?.user && parsed?.token) {
      return { user: normalizeUser(parsed.user), token: parsed.token }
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
  initializing: Boolean(savedSession.token),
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
        user: normalizeUser(action.payload.user),
        token: action.payload.token,
        isAuthenticated: true,
        initializing: false,
        loading: false,
        error: null,
      }
    case 'AUTH_VERIFIED':
      return {
        ...state,
        user: normalizeUser(action.payload),
        isAuthenticated: true,
        initializing: false,
      }
    case 'AUTH_ERROR':
      return {
        ...state,
        loading: false,
        initializing: false,
        error: action.payload,
      }
    case 'AUTH_LOGOUT':
      return {
        user: null,
        token: null,
        isAuthenticated: false,
        initializing: false,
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
    localStorage.setItem(
      AUTH_STORAGE_KEY,
      JSON.stringify({ user: normalizeUser(user), token })
    )
  } catch {
    // Ignore storage quota errors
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

  useEffect(() => {
    const handleUnauthorized = () => {
      clearSession()
      dispatch({ type: 'AUTH_LOGOUT' })
    }
    window.addEventListener('campus360:unauthorized', handleUnauthorized)
    return () => {
      window.removeEventListener('campus360:unauthorized', handleUnauthorized)
    }
  }, [])

  useEffect(() => {
    let active = true
    if (!state.token) return undefined

    authApi
      .me(state.token)
      .then((res) => {
        if (!active) return
        persistSession(res.user, state.token)
        dispatch({ type: 'AUTH_VERIFIED', payload: res.user })
      })
      .catch(() => {
        if (!active) return
        clearSession()
        dispatch({ type: 'AUTH_LOGOUT' })
      })

    return () => {
      active = false
    }
  }, [state.token])

  const login = useCallback(async (email, password) => {
    dispatch({ type: 'AUTH_START' })
    try {
      const res = await authApi.login({
        email: email.trim(),
        password,
      })
      const normalized = normalizeUser(res.user)
      persistSession(normalized, res.token)
      dispatch({
        type: 'AUTH_SUCCESS',
        payload: { user: normalized, token: res.token },
      })
      return { ok: true, user: normalized }
    } catch (err) {
      dispatch({
        type: 'AUTH_ERROR',
        payload: err.message || 'Sign in failed.',
      })
      return { ok: false, error: err.message }
    }
  }, [])

  const loginWithDemoRole = useCallback(
    async (role) => {
      const creds = DEMO_CREDENTIALS[role]
      if (!creds) {
        dispatch({ type: 'AUTH_ERROR', payload: `Unknown demo role: ${role}` })
        return { ok: false }
      }
      return login(creds.email, creds.password)
    },
    [login]
  )

  const register = useCallback(async ({ name, email, password, role, department }) => {
    dispatch({ type: 'AUTH_START' })
    try {
      const res = await authApi.register({
        name: name.trim(),
        email: email.trim(),
        password,
        role: role || 'student',
        department: department || 'Computer Science',
      })
      const normalized = normalizeUser(res.user)
      persistSession(normalized, res.token)
      dispatch({
        type: 'AUTH_SUCCESS',
        payload: { user: normalized, token: res.token },
      })
      return { ok: true, user: normalized }
    } catch (err) {
      dispatch({
        type: 'AUTH_ERROR',
        payload: err.message || 'Registration failed.',
      })
      return { ok: false, error: err.message }
    }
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
