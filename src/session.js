// ADDED for Google Sign-In: the real session lives in an HttpOnly cookie managed
// by the backend. localStorage keeps only display-only { userId, fullName }.
const KEY = 'schedulo.session'

export function readSession() {
  try {
    return JSON.parse(localStorage.getItem(KEY))
  } catch {
    return null
  }
}

export function saveSession(session) {
  localStorage.setItem(KEY, JSON.stringify(session))
}

export function clearSession() {
  localStorage.removeItem(KEY)
}
