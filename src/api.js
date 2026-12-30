// Thin client for the Spring Boot API. Responses use the shared wrapper
// { status: boolean, data: ... }; errors put a message in `data`.
const BASE = import.meta.env.VITE_API_BASE_URL ?? ''

async function request(path, { method = 'GET', body } = {}) {
  let response
  try {
    response = await fetch(`${BASE}${path}`, {
      method,
      // ADDED for Google Sign-In: send the HttpOnly Schedulo session cookie on every request.
      credentials: 'include',
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new Error('Cannot reach the API. Is the backend running on port 8080?')
  }

  let payload = null
  try {
    payload = await response.json()
  } catch {
    // Some error responses have no JSON body.
  }

  if (!response.ok || payload?.status === false) {
    const detail = payload?.data
    const message =
      typeof detail === 'string'
        ? detail
        : detail?.message ??
          (response.status >= 500
            ? 'The API is not responding. Is the backend running on port 8080?'
            : `Request failed (${response.status})`)
    throw new Error(message)
  }

  return payload?.data
}

export const api = {
  register: (body) => request('/api/user/register', { method: 'POST', body }),
  login: (body) => request('/api/user/login', { method: 'POST', body }),

  // ADDED for Google Sign-In, sessions, and password recovery.
  googleSignIn: (body) => request('/api/auth/google', { method: 'POST', body }),
  me: () => request('/api/auth/me'),
  logout: () => request('/api/auth/logout', { method: 'POST' }),
  setPassword: (body) => request('/api/auth/set-password', { method: 'POST', body }),
  forgotPassword: (body) => request('/api/auth/forgot-password', { method: 'POST', body }),
  resetPassword: (body) => request('/api/auth/reset-password', { method: 'POST', body }),

  createService: (body) => request('/api/userId/new-service-name', { method: 'POST', body }),
  updateBusinessName: (body) => request('/api/userId/business-name', { method: 'PUT', body }),
  updateServiceName: (body) => request('/api/userId/update-service-name', { method: 'PUT', body }),
  updatePrice: (body) => request('/api/userId/price-per-chunk', { method: 'PUT', body }),
  updateTimeChunk: (body) => request('/api/userId/time-chunk', { method: 'PUT', body }),
  updateWorkingTime: (body) => request('/api/userId/working-time', { method: 'PUT', body }),

  availability: (body) => request('/api/booking/availability', { method: 'POST', body }),
  bookMeeting: (body) => request('/api/booking/book-meeting', { method: 'POST', body }),

  // AI intake is conversation-only; the customer confirms a real slot via bookMeeting.
  intake: (body) => request('/api/ai/intake', { method: 'POST', body }),

  // Dashboard additions: provider settings and the provider's confirmed bookings.
  providerDetails: (userId) => request(`/api/userId/provider/${encodeURIComponent(userId)}`),
  providerBookings: (userId) => request(`/api/booking/provider/${encodeURIComponent(userId)}`),
}
