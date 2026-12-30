// ADDED for Google Sign-In: authorization-code popup flow.
// The OAuth client ID is public (not a secret); the client secret and code exchange
// stay on the backend. This uses Google Identity Services' code client with
// ux_mode: 'popup' and redirect_uri: 'postmessage': Google delivers the one-time code
// to the callback, and the backend exchanges it with redirect_uri=postmessage.
// Google requests offline access + consent for a refresh token (future Calendar phases).

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID ||
  '901847081908-0ncd8rhabcvhptemej1vqpdkc5quqtcq.apps.googleusercontent.com'
const GIS_SCRIPT_URL = 'https://accounts.google.com/gsi/client'

let gisLoading = null

function gisReady() {
  return Boolean(window.google?.accounts?.oauth2?.initCodeClient)
}

function loadGis() {
  if (gisReady()) return Promise.resolve()
  if (gisLoading) return gisLoading

  const pending = new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = GIS_SCRIPT_URL
    script.async = true
    script.defer = true
    script.onload = () => {
      if (gisReady()) {
        resolve()
      } else {
        reject(new Error('Google Sign-In could not be loaded. Please try again.'))
      }
    }
    script.onerror = () => {
      reject(new Error('Google Sign-In could not be loaded. Please try again.'))
    }
    document.head.appendChild(script)
  })
  gisLoading = pending
  const clear = () => {
    if (gisLoading === pending) gisLoading = null
  }
  pending.then(clear, clear)
  return pending
}

function openGooglePopup() {
  return new Promise((resolve, reject) => {
    const client = window.google.accounts.oauth2.initCodeClient({
      client_id: CLIENT_ID,
      scope: 'openid email profile',
      ux_mode: 'popup',
      redirect_uri: 'postmessage',
      callback: (response) => {
        if (response?.error) {
          reject(new Error('Google sign-in was cancelled or failed.'))
        } else if (response?.code) {
          resolve(response.code)
        } else {
          reject(new Error('Google sign-in did not return a code.'))
        }
      },
      error_callback: (error) => {
        const type = error?.type
        if (type === 'popup_failed_to_open') {
          reject(new Error('Please allow popups for this site to sign in with Google.'))
        } else if (type === 'popup_closed') {
          reject(new Error('Google sign-in was closed.'))
        } else {
          reject(new Error(error?.message || 'Google sign-in could not start.'))
        }
      },
    })
    client.requestCode()
  })
}

export function requestGoogleCode() {
  if (!CLIENT_ID) {
    return Promise.reject(new Error('Google Sign-In is not configured'))
  }
  // When the GIS script is already loaded (it is included in index.html), requestCode()
  // runs synchronously inside the click gesture, so browsers do not treat the popup as blocked.
  if (gisReady()) {
    return openGooglePopup()
  }
  return loadGis().then(openGooglePopup)
}
