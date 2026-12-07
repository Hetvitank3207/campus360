import {
  useCallback,
  useEffect,
  useMemo,
  useReducer,
} from 'react'
import { useAuth } from '../hooks/useAuth'
import { notificationsApi } from '../services/api'
import { CampusDataContext } from './contexts'

const initialState = {
  notifications: [],
  unreadCount: 0,
  notificationsLoading: false,
  notificationsError: null,
}

function campusReducer(state, action) {
  switch (action.type) {
    case 'NOTIF_LOADING':
      return { ...state, notificationsLoading: true, notificationsError: null }
    case 'NOTIF_LOADED':
      return {
        ...state,
        notifications: action.payload.items,
        unreadCount: action.payload.unreadCount,
        notificationsLoading: false,
        notificationsError: null,
      }
    case 'NOTIF_ERROR':
      return {
        ...state,
        notificationsLoading: false,
        notificationsError: action.payload,
      }
    case 'NOTIF_MARK_READ': {
      const updated = state.notifications.map((n) =>
        (n._id || n.id) === action.payload ? { ...n, isRead: true } : n
      )
      return {
        ...state,
        notifications: updated,
        unreadCount: updated.filter((n) => !n.isRead).length,
      }
    }
    case 'NOTIF_MARK_ALL_READ':
      return {
        ...state,
        notifications: state.notifications.map((n) => ({ ...n, isRead: true })),
        unreadCount: 0,
      }
    case 'NOTIF_RESET':
      return initialState
    default:
      return state
  }
}

export function CampusDataProvider({ children }) {
  const { isAuthenticated, token } = useAuth()
  const [state, dispatch] = useReducer(campusReducer, initialState)

  const refreshNotifications = useCallback(async () => {
    if (!isAuthenticated || !token) {
      dispatch({ type: 'NOTIF_RESET' })
      return
    }
    dispatch({ type: 'NOTIF_LOADING' })
    try {
      const res = await notificationsApi.list({ limit: 40 })
      dispatch({
        type: 'NOTIF_LOADED',
        payload: {
          items: res.data || [],
          unreadCount: res.unreadCount ?? 0,
        },
      })
    } catch (err) {
      dispatch({
        type: 'NOTIF_ERROR',
        payload: err.message || 'Failed to load notifications.',
      })
    }
  }, [isAuthenticated, token])

  const scheduleNotificationSync = useCallback(() => {
    window.setTimeout(() => {
      refreshNotifications()
    }, 450)
  }, [refreshNotifications])

  useEffect(() => {
    if (isAuthenticated && token) {
      refreshNotifications()
    } else {
      dispatch({ type: 'NOTIF_RESET' })
    }
  }, [isAuthenticated, token, refreshNotifications])

  const markNotificationRead = useCallback(async (id) => {
    dispatch({ type: 'NOTIF_MARK_READ', payload: id })
    try {
      await notificationsApi.markRead(id)
    } catch {
      // Best-effort sync
    }
  }, [])

  const markAllNotificationsRead = useCallback(async () => {
    dispatch({ type: 'NOTIF_MARK_ALL_READ' })
    try {
      await notificationsApi.markAllRead()
    } catch {
      // Best-effort sync
    }
  }, [])

  const value = useMemo(
    () => ({
      ...state,
      refreshNotifications,
      scheduleNotificationSync,
      markNotificationRead,
      markAllNotificationsRead,
    }),
    [
      state,
      refreshNotifications,
      scheduleNotificationSync,
      markNotificationRead,
      markAllNotificationsRead,
    ]
  )

  return (
    <CampusDataContext.Provider value={value}>
      {children}
    </CampusDataContext.Provider>
  )
}
