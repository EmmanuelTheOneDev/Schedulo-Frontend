import { api } from '../api.js'

function jsonResponse(body, { ok = true, status = 200 } = {}) {
  return {
    ok,
    status,
    json: vi.fn().mockResolvedValue(body),
  }
}

describe('api', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn())
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('sends the session cookie on requests', async () => {
    fetch.mockResolvedValue(jsonResponse({ status: true, data: { userId: 'u1', fullName: 'Ada' } }))

    await api.me()

    expect(fetch).toHaveBeenCalledWith('/api/auth/me', expect.objectContaining({ credentials: 'include' }))
  })

  it('calls the Google sign-in endpoint with the authorization code', async () => {
    fetch.mockResolvedValue(jsonResponse({ status: true, data: { userId: 'u1', fullName: 'Ada' } }))

    const result = await api.googleSignIn({ code: 'abc' })

    expect(fetch).toHaveBeenCalledWith(
      '/api/auth/google',
      expect.objectContaining({
        method: 'POST',
        credentials: 'include',
        body: JSON.stringify({ code: 'abc' }),
      }),
    )
    expect(result).toEqual({ userId: 'u1', fullName: 'Ada' })
  })

  it('calls the forgot-password and reset-password endpoints', async () => {
    fetch.mockResolvedValue(jsonResponse({ status: true, data: 'ok' }))

    await api.forgotPassword({ email: 'ada@example.com' })
    await api.resetPassword({ token: 't1', newPassword: 'secret123' })

    expect(fetch).toHaveBeenNthCalledWith(
      1,
      '/api/auth/forgot-password',
      expect.objectContaining({ method: 'POST', body: JSON.stringify({ email: 'ada@example.com' }) }),
    )
    expect(fetch).toHaveBeenNthCalledWith(
      2,
      '/api/auth/reset-password',
      expect.objectContaining({ method: 'POST', body: JSON.stringify({ token: 't1', newPassword: 'secret123' }) }),
    )
  })

  it('calls logout and set-password', async () => {
    fetch.mockResolvedValue(jsonResponse({ status: true, data: 'ok' }))

    await api.logout()
    await api.setPassword({ newPassword: 'secret123' })

    expect(fetch).toHaveBeenNthCalledWith(
      1,
      '/api/auth/logout',
      expect.objectContaining({ method: 'POST' }),
    )
    expect(fetch).toHaveBeenNthCalledWith(
      2,
      '/api/auth/set-password',
      expect.objectContaining({ method: 'POST', body: JSON.stringify({ newPassword: 'secret123' }) }),
    )
  })

  it('throws the API error message when the request fails', async () => {
    fetch.mockResolvedValue(jsonResponse({ status: false, data: 'Authentication required' }, { ok: false, status: 401 }))

    await expect(api.me()).rejects.toThrow('Authentication required')
  })
})
