// ADDED for Google Sign-In: authorization-code popup flow.
// The OAuth client ID is public (not a secret); the client secret and code exchange
// stay on the backend. `redirect_uri=postmessage` lets Google return the code to
// this tab via postMessage, and `access_type=offline` + `prompt=consent` request a
// refresh token for the future Google Calendar phases.

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID ||
  '901847081908-0ncd8rhabcvhptemej1vqpdkc5quqtcq.apps.googleusercontent.com'
const AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth'
const GOOGLE_ORIGIN = 'https://accounts.google.com'

function newState() {
  const bytes = new Uint8Array(16)
  if (globalThis.crypto?.getRandomValues) {
    globalThis.crypto.getRandomValues(bytes)
  } else {
    for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256)
  }
  return [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('')
}

export function requestGoogleCode() {
  return new Promise((resolve, reject) => {
    if (!CLIENT_ID) {
      reject(new Error('Google Sign-In is not configured'))
      return
    }

    const state = newState()
    const params = new URLSearchParams({
      client_id: CLIENT_ID,
      redirect_uri: 'postmessage',
      response_type: 'code',
      scope: 'openid email profile',
      access_type: 'offline',
      prompt: 'consent',
      include_granted_scopes: 'true',
      origin: window.location.origin,
      state,
    })

    const width = 480
    const height = 640
    const left = Math.max(0, Math.round((window.screen.width - width) / 2))
    const top = Math.max(0, Math.round((window.screen.height - height) / 2))
    const popup = window.open(
      `${AUTH_URL}?${params.toString()}`,
      'schedulo-google-auth',
      `width=${width},height=${height},left=${left},top=${top}`,
    )
    if (!popup) {
      reject(new Error('Please allow popups for this site to sign in with Google.'))
      return
    }
    popup.focus()

    let settled = false
    let pollTimer = null
    function finish(fn, value) {
      if (settled) return
      settled = true
      window.removeEventListener('message', onMessage)
      if (pollTimer !== null) clearInterval(pollTimer)
      fn(value)
    }

    function handlePayload(data) {
      if (!data || typeof data !== 'object' || data.state !== state) return
      if (data.error) {
        finish(reject, new Error('Google sign-in was cancelled or failed.'))
      } else if (data.code) {
        finish(resolve, data.code)
      }
    }

    function onMessage(event) {
      if (event.origin !== GOOGLE_ORIGIN || event.source !== popup) return
      handlePayload(event.data)
    }

    // Fallback for a redirect_uri configured as our own origin instead of postmessage.
    function poll() {
      if (popup.closed) {
        finish(reject, new Error('Google sign-in was closed.'))
        return
      }
      try {
        const url = new URL(popup.location.href)
        if (url.origin === window.location.origin && (url.searchParams.has('code') || url.searchParams.has('error'))) {
          handlePayload({
            code: url.searchParams.get('code'),
            error: url.searchParams.get('error'),
            state: url.searchParams.get('state'),
          })
          popup.close()
        }
      } catch {
        // The popup is still on accounts.google.com; cross-origin location is unreadable.
      }
    }

    window.addEventListener('message', onMessage)
    pollTimer = setInterval(poll, 400)
  })
}
