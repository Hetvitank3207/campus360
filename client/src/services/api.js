const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api'

const AUTH_STORAGE_KEY = 'campus360_auth_session'

function getStoredToken() {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY)
    if (!raw) return null
    return JSON.parse(raw)?.token || null
  } catch {
    return null
  }
}

function buildQuery(params = {}) {
  const sp = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      sp.set(key, String(value))
    }
  })
  const qs = sp.toString()
  return qs ? `?${qs}` : ''
}

async function request(path, { method = 'GET', body, params, token } = {}) {
  const authToken = token || getStoredToken()
  const headers = {
    'Content-Type': 'application/json',
  }
  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`
  }

  let response
  try {
    response = await fetch(`${API_BASE_URL}${path}${buildQuery(params)}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    const err = new Error(
      'Unable to reach the Campus360 backend server. Verify the server is running.'
    )
    err.status = 0
    throw err
  }

  const data = await response.json().catch(() => null)

  if (!response.ok) {
    if (
      response.status === 401 &&
      !path.startsWith('/auth/login') &&
      !path.startsWith('/auth/register')
    ) {
      window.dispatchEvent(new CustomEvent('campus360:unauthorized'))
    }
    const err = new Error(
      data?.message || `Request failed with status ${response.status}`
    )
    err.status = response.status
    err.data = data
    throw err
  }

  return data
}

export const authApi = {
  login: (credentials) =>
    request('/auth/login', { method: 'POST', body: credentials }),
  register: (payload) =>
    request('/auth/register', { method: 'POST', body: payload }),
  me: (token) => request('/auth/me', { token }),
}

export const dashboardApi = {
  getStats: () => request('/dashboard/stats'),
  getStudentStats: () => request('/dashboard/student'),
  getFacultyStats: () => request('/dashboard/faculty'),
  getAdminStats: () => request('/dashboard/admin'),
  getCacheStats: () => request('/dashboard/cache-stats'),
}

export const complaintsApi = {
  list: (params) => request('/complaints', { params }),
  get: (id) => request(`/complaints/${id}`),
  create: (payload) =>
    request('/complaints', { method: 'POST', body: payload }),
  update: (id, payload) =>
    request(`/complaints/${id}`, { method: 'PUT', body: payload }),
  remove: (id) => request(`/complaints/${id}`, { method: 'DELETE' }),
}

export const resourcesApi = {
  list: (params) => request('/resources', { params }),
  create: (payload) =>
    request('/resources', { method: 'POST', body: payload }),
  update: (id, payload) =>
    request(`/resources/${id}`, { method: 'PUT', body: payload }),
  remove: (id) => request(`/resources/${id}`, { method: 'DELETE' }),
}

export const bookingsApi = {
  list: (params) => request('/bookings', { params }),
  create: (payload) =>
    request('/bookings', { method: 'POST', body: payload }),
  updateStatus: (id, status) =>
    request(`/bookings/${id}/status`, { method: 'PUT', body: { status } }),
}

export const usersApi = {
  list: (params) => request('/users', { params }),
  toggleStatus: (id, isActive) =>
    request(`/users/${id}/status`, { method: 'PUT', body: { isActive } }),
  updateRole: (id, role) =>
    request(`/users/${id}/role`, { method: 'PUT', body: { role } }),
}

export const notificationsApi = {
  list: (params) => request('/notifications', { params }),
  markRead: (id) => request(`/notifications/${id}/read`, { method: 'PUT' }),
  markAllRead: () => request('/notifications/read-all', { method: 'PUT' }),
}
