// The backend has no token-based auth yet, so the signed-in user is kept
// in localStorage: { userId, fullName }.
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
