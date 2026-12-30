import { requestGoogleCode } from '../googleAuth.js'

function googleMessage(data, source = window) {
  return new MessageEvent('message', { data, origin: 'https://accounts.google.com', source })
}

describe('requestGoogleCode', () => {
  beforeEach(() => {
    vi.spyOn(window, 'focus').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('opens the Google authorization-code popup with offline access and resolves with the code', async () => {
    const open = vi.spyOn(window, 'open').mockReturnValue(window)
    const pending = requestGoogleCode()

    expect(open).toHaveBeenCalledTimes(1)
    const [url] = open.mock.calls[0]
    const params = new URL(url).searchParams
    expect(url.startsWith('https://accounts.google.com/o/oauth2/v2/auth?')).toBe(true)
    expect(params.get('client_id')).toBe(
      '901847081908-0ncd8rhabcvhptemej1vqpdkc5quqtcq.apps.googleusercontent.com',
    )
    expect(params.get('redirect_uri')).toBe('postmessage')
    expect(params.get('response_type')).toBe('code')
    expect(params.get('scope')).toBe('openid email profile')
    expect(params.get('access_type')).toBe('offline')
    expect(params.get('prompt')).toBe('consent')
    expect(params.get('origin')).toBe(window.location.origin)
    const state = params.get('state')
    expect(state).toBeTruthy()

    window.dispatchEvent(googleMessage({ code: 'auth-code-1', state }))

    await expect(pending).resolves.toBe('auth-code-1')
  })

  it('ignores messages from another origin or with a different state', async () => {
    vi.spyOn(window, 'open').mockReturnValue(window)
    const pending = requestGoogleCode()
    const state = new URL(window.open.mock.calls[0][0]).searchParams.get('state')

    window.dispatchEvent(
      new MessageEvent('message', {
        data: { code: 'wrong-origin', state },
        origin: 'https://evil.example',
        source: window,
      }),
    )
    window.dispatchEvent(googleMessage({ code: 'wrong-state', state: 'other' }))
    window.dispatchEvent(googleMessage({ code: 'right-code', state }))

    await expect(pending).resolves.toBe('right-code')
  })

  it('rejects when Google returns an error', async () => {
    vi.spyOn(window, 'open').mockReturnValue(window)
    const pending = requestGoogleCode()
    const state = new URL(window.open.mock.calls[0][0]).searchParams.get('state')

    window.dispatchEvent(googleMessage({ error: 'access_denied', state }))

    await expect(pending).rejects.toThrow('Google sign-in was cancelled or failed.')
  })

  it('rejects when the popup is blocked', async () => {
    vi.spyOn(window, 'open').mockReturnValue(null)

    await expect(requestGoogleCode()).rejects.toThrow('Please allow popups')
  })

  it('reads the code from the popup URL when redirect_uri is our own origin', async () => {
    vi.useFakeTimers()
    const popup = {
      closed: false,
      focus: vi.fn(),
      close: vi.fn(),
      location: { href: 'https://accounts.google.com/' },
    }
    vi.spyOn(window, 'open').mockReturnValue(popup)
    const pending = requestGoogleCode()
    const state = new URL(window.open.mock.calls[0][0]).searchParams.get('state')

    popup.location.href = `${window.location.origin}/auth?code=polled-code&state=${state}`
    await vi.advanceTimersByTimeAsync(500)

    await expect(pending).resolves.toBe('polled-code')
    expect(popup.close).toHaveBeenCalledTimes(1)
  })

  it('rejects when the popup is closed before sign-in completes', async () => {
    vi.useFakeTimers()
    const fakePopup = { closed: false, focus: vi.fn(), location: { href: 'https://accounts.google.com/' } }
    vi.spyOn(window, 'open').mockReturnValue(fakePopup)
    const pending = requestGoogleCode()

    fakePopup.closed = true
    const assertion = expect(pending).rejects.toThrow('Google sign-in was closed.')
    await vi.advanceTimersByTimeAsync(500)

    await assertion
  })
})
