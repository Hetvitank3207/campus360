import {
  useCallback,
  useEffect,
  useMemo,
  useReducer,
} from 'react'
import {
  INITIAL_ACTIVITIES,
  INITIAL_BOOKINGS,
  INITIAL_COMPLAINTS,
  INITIAL_NOTIFICATIONS,
  INITIAL_RESOURCES,
  INITIAL_USERS,
} from '../data/mockData'
import { hasBookingConflict } from '../utils/formatters'
import { CampusDataContext } from './contexts'

const DATA_STORAGE_KEY = 'campus360_phase1_store_v1'

function getDefaultData() {
  return {
    users: INITIAL_USERS,
    complaints: INITIAL_COMPLAINTS,
    resources: INITIAL_RESOURCES,
    bookings: INITIAL_BOOKINGS,
    notifications: INITIAL_NOTIFICATIONS,
    activities: INITIAL_ACTIVITIES,
    loading: false,
    error: null,
  }
}

function loadStoredData() {
  try {
    const raw = localStorage.getItem(DATA_STORAGE_KEY)
    if (!raw) return getDefaultData()
    const parsed = JSON.parse(raw)
    return {
      ...getDefaultData(),
      ...parsed,
      loading: false,
      error: null,
    }
  } catch {
    return getDefaultData()
  }
}

function campusReducer(state, action) {
  switch (action.type) {
    case 'REGISTER_USER_RECORD': {
      const exists = state.users.some(
        (u) => u.email.toLowerCase() === action.payload.email.toLowerCase()
      )
      if (exists) return state
      return {
        ...state,
        users: [action.payload, ...state.users],
        activities: [
          {
            id: `ACT-${Date.now()}`,
            title: `New ${action.payload.role} registered: ${action.payload.name}`,
            actor: action.payload.name,
            tone: 'info',
            createdAt: new Date().toISOString(),
          },
          ...state.activities,
        ],
      }
    }

    case 'ADD_COMPLAINT': {
      const complaint = action.payload
      return {
        ...state,
        complaints: [complaint, ...state.complaints],
        notifications: [
          {
            id: `NTF-${Date.now()}`,
            userId: 'u-admin-1',
            targetRole: 'admin',
            message: `New ${complaint.priority} complaint ${complaint.id}: "${complaint.title}" reported by ${complaint.createdByName}.`,
            type: 'complaint',
            isRead: false,
            createdAt: new Date().toISOString(),
          },
          ...state.notifications,
        ],
        activities: [
          {
            id: `ACT-${Date.now()}`,
            title: `${complaint.priority} complaint created (${complaint.id})`,
            actor: complaint.createdByName,
            tone: complaint.priority === 'Critical' ? 'danger' : 'warning',
            createdAt: new Date().toISOString(),
          },
          ...state.activities,
        ],
      }
    }

    case 'UPDATE_COMPLAINT': {
      const { id, updates, actorName } = action.payload
      const prev = state.complaints.find((c) => c.id === id)
      if (!prev) return state

      const updated = {
        ...prev,
        ...updates,
        updatedAt: new Date().toISOString(),
      }

      const statusChanged = updates.status && updates.status !== prev.status
      const newNotifications = statusChanged
        ? [
            {
              id: `NTF-${Date.now()}`,
              userId: prev.createdBy,
              targetRole: 'student',
              message: `Complaint ${prev.id} ("${prev.title}") status updated to ${updates.status}.`,
              type: 'complaint',
              isRead: false,
              createdAt: new Date().toISOString(),
            },
            ...state.notifications,
          ]
        : state.notifications

      const newActivities = [
        {
          id: `ACT-${Date.now()}`,
          title: statusChanged
            ? `${prev.id} changed to ${updates.status}`
            : `Updated complaint ${prev.id}`,
          actor: actorName || 'System',
          tone:
            updates.status === 'Resolved'
              ? 'success'
              : statusChanged
                ? 'info'
                : 'primary',
          createdAt: new Date().toISOString(),
        },
        ...state.activities,
      ]

      return {
        ...state,
        complaints: state.complaints.map((c) => (c.id === id ? updated : c)),
        notifications: newNotifications,
        activities: newActivities,
      }
    }

    case 'DELETE_COMPLAINT': {
      const target = state.complaints.find((c) => c.id === action.payload.id)
      return {
        ...state,
        complaints: state.complaints.filter((c) => c.id !== action.payload.id),
        activities: target
          ? [
              {
                id: `ACT-${Date.now()}`,
                title: `Deleted complaint ${target.id}`,
                actor: action.payload.actorName || 'User',
                tone: 'danger',
                createdAt: new Date().toISOString(),
              },
              ...state.activities,
            ]
          : state.activities,
      }
    }

    case 'ADD_RESOURCE': {
      return {
        ...state,
        resources: [action.payload, ...state.resources],
        activities: [
          {
            id: `ACT-${Date.now()}`,
            title: `Added resource ${action.payload.name}`,
            actor: 'Admin',
            tone: 'success',
            createdAt: new Date().toISOString(),
          },
          ...state.activities,
        ],
      }
    }

    case 'UPDATE_RESOURCE': {
      return {
        ...state,
        resources: state.resources.map((r) =>
          r.id === action.payload.id ? { ...r, ...action.payload.updates } : r
        ),
      }
    }

    case 'DELETE_RESOURCE': {
      return {
        ...state,
        resources: state.resources.filter((r) => r.id !== action.payload),
      }
    }

    case 'ADD_BOOKING': {
      const booking = action.payload
      return {
        ...state,
        bookings: [booking, ...state.bookings],
        notifications: [
          {
            id: `NTF-${Date.now()}`,
            userId: 'u-faculty-1',
            targetRole: 'faculty',
            message: `Booking ${booking.id} for ${booking.resourceName} by ${booking.userName} requires approval.`,
            type: 'booking',
            isRead: false,
            createdAt: new Date().toISOString(),
          },
          ...state.notifications,
        ],
        activities: [
          {
            id: `ACT-${Date.now()}`,
            title: `Booking requested for ${booking.resourceName}`,
            actor: booking.userName,
            tone: 'warning',
            createdAt: new Date().toISOString(),
          },
          ...state.activities,
        ],
      }
    }

    case 'UPDATE_BOOKING_STATUS': {
      const { id, status, actorName } = action.payload
      const target = state.bookings.find((b) => b.id === id)
      if (!target) return state

      return {
        ...state,
        bookings: state.bookings.map((b) =>
          b.id === id ? { ...b, status } : b
        ),
        notifications: [
          {
            id: `NTF-${Date.now()}`,
            userId: target.userId,
            targetRole: 'student',
            message: `Your booking ${target.id} for ${target.resourceName} was ${status}.`,
            type: 'booking',
            isRead: false,
            createdAt: new Date().toISOString(),
          },
          ...state.notifications,
        ],
        activities: [
          {
            id: `ACT-${Date.now()}`,
            title: `Booking ${target.id} (${target.resourceName}) ${status}`,
            actor: actorName || 'Reviewer',
            tone: status === 'Approved' ? 'success' : 'danger',
            createdAt: new Date().toISOString(),
          },
          ...state.activities,
        ],
      }
    }

    case 'TOGGLE_USER_STATUS': {
      const target = state.users.find((u) => u.id === action.payload)
      if (!target) return state
      const nextActive = !target.isActive
      return {
        ...state,
        users: state.users.map((u) =>
          u.id === action.payload ? { ...u, isActive: nextActive } : u
        ),
        activities: [
          {
            id: `ACT-${Date.now()}`,
            title: `${target.name} account ${nextActive ? 'activated' : 'deactivated'}`,
            actor: 'Admin',
            tone: nextActive ? 'success' : 'warning',
            createdAt: new Date().toISOString(),
          },
          ...state.activities,
        ],
      }
    }

    case 'UPDATE_USER_ROLE': {
      return {
        ...state,
        users: state.users.map((u) =>
          u.id === action.payload.id ? { ...u, role: action.payload.role } : u
        ),
      }
    }

    case 'MARK_NOTIFICATION_READ': {
      return {
        ...state,
        notifications: state.notifications.map((n) =>
          n.id === action.payload ? { ...n, isRead: true } : n
        ),
      }
    }

    case 'MARK_ALL_NOTIFICATIONS_READ': {
      const { userId, role } = action.payload
      return {
        ...state,
        notifications: state.notifications.map((n) =>
          n.userId === userId || n.targetRole === role ? { ...n, isRead: true } : n
        ),
      }
    }

    case 'RESET_DEMO_DATA':
      return getDefaultData()

    default:
      return state
  }
}

export function CampusDataProvider({ children }) {
  const [state, dispatch] = useReducer(campusReducer, undefined, loadStoredData)
  const { users, complaints, resources, bookings, notifications, activities } =
    state

  useEffect(() => {
    try {
      localStorage.setItem(
        DATA_STORAGE_KEY,
        JSON.stringify({
          users,
          complaints,
          resources,
          bookings,
          notifications,
          activities,
        })
      )
    } catch {
      // Ignore storage write errors
    }
  }, [users, complaints, resources, bookings, notifications, activities])

  const registerUserRecord = useCallback((user) => {
    dispatch({ type: 'REGISTER_USER_RECORD', payload: user })
  }, [])

  const addComplaint = useCallback((data, currentUser) => {
    const newComplaint = {
      id: `CMP-${Math.floor(100 + Math.random() * 900)}`,
      title: data.title.trim(),
      description: data.description.trim(),
      category: data.category,
      priority: data.priority,
      status: 'Open',
      location: data.location.trim(),
      department: currentUser.department || 'General',
      createdBy: currentUser.id,
      createdByName: currentUser.name,
      assignedTo: '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    dispatch({ type: 'ADD_COMPLAINT', payload: newComplaint })
    return newComplaint
  }, [])

  const updateComplaint = useCallback((id, updates, actorName) => {
    dispatch({ type: 'UPDATE_COMPLAINT', payload: { id, updates, actorName } })
  }, [])

  const deleteComplaint = useCallback((id, actorName) => {
    dispatch({ type: 'DELETE_COMPLAINT', payload: { id, actorName } })
  }, [])

  const addResource = useCallback((data) => {
    const resource = {
      id: `RES-${Math.floor(10 + Math.random() * 90)}`,
      name: data.name.trim(),
      type: data.type,
      location: data.location.trim(),
      capacity: Number(data.capacity) || 1,
      availability: data.availability ?? true,
      department: data.department || 'Campus Operations',
    }
    dispatch({ type: 'ADD_RESOURCE', payload: resource })
    return resource
  }, [])

  const updateResource = useCallback((id, updates) => {
    dispatch({ type: 'UPDATE_RESOURCE', payload: { id, updates } })
  }, [])

  const deleteResource = useCallback((id) => {
    dispatch({ type: 'DELETE_RESOURCE', payload: id })
  }, [])

  const addBooking = useCallback(
    (data, currentUser) => {
      const resource = state.resources.find((r) => r.id === data.resourceId)
      if (!resource) {
        return { ok: false, error: 'Selected resource does not exist.' }
      }
      if (!resource.availability) {
        return { ok: false, error: 'This resource is currently marked unavailable.' }
      }
      if (new Date(data.endTime) <= new Date(data.startTime)) {
        return { ok: false, error: 'End time must be after start time.' }
      }

      const conflict = hasBookingConflict(
        state.bookings,
        data.resourceId,
        data.startTime,
        data.endTime
      )
      if (conflict) {
        return {
          ok: false,
          error: `Double-booking prevented: overlaps with approved booking ${conflict.id} (${conflict.userName}).`,
        }
      }

      const booking = {
        id: `BKG-${Math.floor(200 + Math.random() * 800)}`,
        resourceId: resource.id,
        resourceName: resource.name,
        userId: currentUser.id,
        userName: currentUser.name,
        department: currentUser.department || resource.department,
        purpose: data.purpose.trim(),
        startTime: data.startTime,
        endTime: data.endTime,
        status: 'Pending',
        createdAt: new Date().toISOString(),
      }
      dispatch({ type: 'ADD_BOOKING', payload: booking })
      return { ok: true, booking }
    },
    [state.resources, state.bookings]
  )

  const updateBookingStatus = useCallback(
    (id, status, actorName) => {
      const target = state.bookings.find((b) => b.id === id)
      if (!target) return { ok: false, error: 'Booking not found.' }

      if (status === 'Approved') {
        const conflict = hasBookingConflict(
          state.bookings,
          target.resourceId,
          target.startTime,
          target.endTime,
          target.id
        )
        if (conflict) {
          return {
            ok: false,
            error: `Cannot approve: conflicts with approved booking ${conflict.id} (${conflict.userName}).`,
          }
        }
      }

      dispatch({
        type: 'UPDATE_BOOKING_STATUS',
        payload: { id, status, actorName },
      })
      return { ok: true }
    },
    [state.bookings]
  )

  const toggleUserStatus = useCallback((id) => {
    dispatch({ type: 'TOGGLE_USER_STATUS', payload: id })
  }, [])

  const updateUserRole = useCallback((id, role) => {
    dispatch({ type: 'UPDATE_USER_ROLE', payload: { id, role } })
  }, [])

  const markNotificationRead = useCallback((id) => {
    dispatch({ type: 'MARK_NOTIFICATION_READ', payload: id })
  }, [])

  const markAllNotificationsRead = useCallback((userId, role) => {
    dispatch({ type: 'MARK_ALL_NOTIFICATIONS_READ', payload: { userId, role } })
  }, [])

  const resetDemoData = useCallback(() => {
    localStorage.removeItem(DATA_STORAGE_KEY)
    dispatch({ type: 'RESET_DEMO_DATA' })
  }, [])

  const value = useMemo(
    () => ({
      ...state,
      registerUserRecord,
      addComplaint,
      updateComplaint,
      deleteComplaint,
      addResource,
      updateResource,
      deleteResource,
      addBooking,
      updateBookingStatus,
      toggleUserStatus,
      updateUserRole,
      markNotificationRead,
      markAllNotificationsRead,
      resetDemoData,
    }),
    [
      state,
      registerUserRecord,
      addComplaint,
      updateComplaint,
      deleteComplaint,
      addResource,
      updateResource,
      deleteResource,
      addBooking,
      updateBookingStatus,
      toggleUserStatus,
      updateUserRole,
      markNotificationRead,
      markAllNotificationsRead,
      resetDemoData,
    ]
  )

  return (
    <CampusDataContext.Provider value={value}>
      {children}
    </CampusDataContext.Provider>
  )
}
