import { requestGoogleCode } from '../googleAuth.js'

const CLIENT_ID = '901847081908-0ncd8rhabcvhptemej1vqpdkc5quqtcq.apps.googleusercontent.com'

let capturedConfig
let requestCode

function installGis() {
  requestCode = vi.fn()
  capturedConfig = null
  window.google = {
    accounts: {
      oauth2: {
        initCodeClient: vi.fn((config) => {
          capturedConfig = config
          return { requestCode }
        }),
      },
    },
  }
}

describe('requestGoogleCode', () => {
  afterEach(() => {
    delete window.google
    vi.restoreAllMocks()
  })

  it('opens the Google code client popup with postmessage and resolves with the code', async () => {
    installGis()
    requestCode.mockImplementation(() => {
      capturedConfig.callback({ code: 'auth-code-1', scope: 'openid email profile' })
    })

    const pending = requestGoogleCode()
    // The popup must be requested inside the click gesture when GIS is already loaded.
    expect(requestCode).toHaveBeenCalledTimes(1)

    const code = await pending

    expect(code).toBe('auth-code-1')
    expect(capturedConfig).toEqual(
      expect.objectContaining({
        client_id: CLIENT_ID,
        scope: 'openid email profile',
        ux_mode: 'popup',
        redirect_uri: 'postmessage',
      }),
    )
  })

  it('rejects when Google returns an OAuth error', async () => {
    installGis()
    requestCode.mockImplementation(() => {
      capturedConfig.callback({ error: 'access_denied' })
    })

    await expect(requestGoogleCode()).rejects.toThrow('Google sign-in was cancelled or failed.')
  })

  it('rejects when Google returns no code and no error', async () => {
    installGis()
    requestCode.mockImplementation(() => {
      capturedConfig.callback({})
    })

    await expect(requestGoogleCode()).rejects.toThrow('did not return a code')
  })

  it('reports a blocked popup through the error callback', async () => {
    installGis()
    requestCode.mockImplementation(() => {
      capturedConfig.error_callback({ type: 'popup_failed_to_open' })
    })

    await expect(requestGoogleCode()).rejects.toThrow('Please allow popups')
  })

  it('reports a closed popup through the error callback', async () => {
    installGis()
    requestCode.mockImplementation(() => {
      capturedConfig.error_callback({ type: 'popup_closed' })
    })

    await expect(requestGoogleCode()).rejects.toThrow('Google sign-in was closed.')
  })

  it('uses the error message for other non-OAuth popup errors', async () => {
    installGis()
    requestCode.mockImplementation(() => {
      capturedConfig.error_callback({ type: 'unknown', message: 'Something went wrong' })
    })

    await expect(requestGoogleCode()).rejects.toThrow('Something went wrong')
  })

  it('loads the Google Identity Services script when it is not on the page yet', async () => {
    delete window.google
    const appendChild = vi.spyOn(document.head, 'appendChild').mockImplementation((script) => {
      installGis()
      requestCode.mockImplementation(() => {
        capturedConfig.callback({ code: 'loaded-code' })
      })
      script.onload()
      return script
    })

    await expect(requestGoogleCode()).resolves.toBe('loaded-code')
    expect(appendChild).toHaveBeenCalledTimes(1)
    const script = appendChild.mock.calls[0][0]
    expect(script.tagName).toBe('SCRIPT')
    expect(script.src).toBe('https://accounts.google.com/gsi/client')
  })

  it('rejects when the Google Identity Services script fails to load', async () => {
    delete window.google
    vi.spyOn(document.head, 'appendChild').mockImplementation((script) => {
      script.onerror()
      return script
    })

    await expect(requestGoogleCode()).rejects.toThrow('Google Sign-In could not be loaded')
  })

  it('rejects when the Google Identity Services script loads without the code client', async () => {
    delete window.google
    vi.spyOn(document.head, 'appendChild').mockImplementation((script) => {
      script.onload()
      return script
    })

    await expect(requestGoogleCode()).rejects.toThrow('Google Sign-In could not be loaded')
  })
})
