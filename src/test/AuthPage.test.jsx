import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import AuthPage from '../pages/AuthPage.jsx'
import { api } from '../api.js'
import { requestGoogleCode } from '../googleAuth.js'
import { readSession } from '../session.js'

vi.mock('../api.js', () => ({
  api: {
    login: vi.fn(),
    register: vi.fn(),
    googleSignIn: vi.fn(),
    forgotPassword: vi.fn(),
    resetPassword: vi.fn(),
  },
}))

vi.mock('../googleAuth.js', () => ({
  requestGoogleCode: vi.fn(),
}))

function renderAuth(initialEntry = '/auth') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/auth" element={<AuthPage />} />
        <Route path="/dashboard" element={<div>Dashboard page</div>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('AuthPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('validates the login email format before calling the API', async () => {
    const user = userEvent.setup()
    renderAuth()

    await user.type(screen.getByLabelText('Email'), 'not-an-email')
    await user.type(screen.getByLabelText('Password'), 'secret')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(screen.getByRole('alert')).toHaveTextContent('doesn’t look right')
    expect(api.login).not.toHaveBeenCalled()
  })

  it('requires an email for login', async () => {
    const user = userEvent.setup()
    renderAuth()

    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(screen.getByRole('alert')).toHaveTextContent('Email is required.')
    expect(api.login).not.toHaveBeenCalled()
  })

  it('signs in, saves the session and navigates to the dashboard', async () => {
    const user = userEvent.setup()
    api.login.mockResolvedValue({ userId: 'user-1', fullName: 'Jordan Lee' })
    renderAuth()

    await user.type(screen.getByLabelText('Email'), ' Jordan@Example.com ')
    await user.type(screen.getByLabelText('Password'), 'secret')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    await waitFor(() => expect(screen.getByText('Dashboard page')).toBeInTheDocument())
    expect(api.login).toHaveBeenCalledWith({ email: 'Jordan@Example.com', password: 'secret' })
    expect(readSession()).toEqual({ userId: 'user-1', fullName: 'Jordan Lee' })
  })

  it('shows the API error when login fails', async () => {
    const user = userEvent.setup()
    api.login.mockRejectedValue(new Error('Incorrect password'))
    renderAuth()

    await user.type(screen.getByLabelText('Email'), 'jordan@example.com')
    await user.type(screen.getByLabelText('Password'), 'wrong')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Incorrect password')
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeEnabled()
  })

  it('switches to registration and validates email format', async () => {
    const user = userEvent.setup()
    renderAuth()

    await user.click(screen.getByRole('tab', { name: 'Sign up' }))
    expect(screen.getByRole('heading', { name: 'Create your account' })).toBeInTheDocument()

    await user.type(screen.getByLabelText('Email'), 'invalid')
    await user.click(screen.getByRole('button', { name: 'Create account' }))

    expect(screen.getByRole('alert')).toHaveTextContent('doesn’t look right')
    expect(api.register).not.toHaveBeenCalled()
  })

  it('rejects registration when the two email addresses do not match', async () => {
    const user = userEvent.setup()
    renderAuth()
    await user.click(screen.getByRole('tab', { name: 'Sign up' }))

    await user.type(screen.getByLabelText('Email'), 'jordan@example.com')
    await user.type(screen.getByLabelText('Confirm email'), 'other@example.com')
    await user.click(screen.getByRole('button', { name: 'Create account' }))

    expect(screen.getByRole('alert')).toHaveTextContent('don’t match')
    expect(api.register).not.toHaveBeenCalled()
  })

  it('registers with a matching email (case-insensitive) and navigates to the dashboard', async () => {
    const user = userEvent.setup()
    api.register.mockResolvedValue({ userId: 'user-2', fullName: 'Ada Okafor' })
    renderAuth()
    await user.click(screen.getByRole('tab', { name: 'Sign up' }))

    await user.type(screen.getByLabelText('Full name'), 'Ada Okafor')
    await user.type(screen.getByLabelText('Email'), '  Ada@Example.com ')
    await user.type(screen.getByLabelText('Confirm email'), 'ada@example.com')
    await user.type(screen.getByLabelText('Phone number'), '+2348012345678')
    await user.type(screen.getByLabelText('Password'), 'secret')
    await user.click(screen.getByRole('button', { name: 'Create account' }))

    await waitFor(() => expect(screen.getByText('Dashboard page')).toBeInTheDocument())
    expect(api.register).toHaveBeenCalledWith({
      fullName: 'Ada Okafor',
      email: 'Ada@Example.com',
      phoneNumber: '+2348012345678',
      password: 'secret',
    })
    expect(readSession()).toEqual({ userId: 'user-2', fullName: 'Ada Okafor' })
  })

  it('shows the API error when registration fails', async () => {
    const user = userEvent.setup()
    api.register.mockRejectedValue(new Error('Email already exists'))
    renderAuth()
    await user.click(screen.getByRole('tab', { name: 'Sign up' }))

    await user.type(screen.getByLabelText('Email'), 'ada@example.com')
    await user.type(screen.getByLabelText('Confirm email'), 'ada@example.com')
    await user.click(screen.getByRole('button', { name: 'Create account' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Email already exists')
  })

  it('signs in with Google using the returned authorization code', async () => {
    const user = userEvent.setup()
    requestGoogleCode.mockResolvedValue('google-code-123')
    api.googleSignIn.mockResolvedValue({ userId: 'user-3', fullName: 'Ada Okafor' })
    renderAuth()

    await user.click(screen.getByRole('button', { name: 'Continue with Google' }))

    await waitFor(() => expect(screen.getByText('Dashboard page')).toBeInTheDocument())
    expect(api.googleSignIn).toHaveBeenCalledWith({ code: 'google-code-123' })
    expect(readSession()).toEqual({ userId: 'user-3', fullName: 'Ada Okafor' })
  })

  it('shows an error when the Google sign-in popup is closed', async () => {
    const user = userEvent.setup()
    requestGoogleCode.mockRejectedValue(new Error('Google sign-in was closed.'))
    renderAuth()

    await user.click(screen.getByRole('button', { name: 'Continue with Google' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Google sign-in was closed.')
    expect(api.googleSignIn).not.toHaveBeenCalled()
    expect(readSession()).toBeNull()
  })

  it('sends a password reset link from the forgot password form', async () => {
    const user = userEvent.setup()
    api.forgotPassword.mockResolvedValue('If an account exists for that email, a password reset link has been sent.')
    renderAuth()

    await user.click(screen.getByRole('button', { name: 'Forgot password?' }))
    expect(screen.getByRole('heading', { name: 'Reset your password' })).toBeInTheDocument()

    await user.type(screen.getByLabelText('Email'), 'jordan@example.com')
    await user.click(screen.getByRole('button', { name: 'Send reset link' }))

    expect(await screen.findByRole('status')).toHaveTextContent('password reset link has been sent')
    expect(api.forgotPassword).toHaveBeenCalledWith({ email: 'jordan@example.com' })
  })

  it('validates the forgot password email before calling the API', async () => {
    const user = userEvent.setup()
    renderAuth()

    await user.click(screen.getByRole('button', { name: 'Forgot password?' }))
    await user.type(screen.getByLabelText('Email'), 'not-an-email')
    await user.click(screen.getByRole('button', { name: 'Send reset link' }))

    expect(screen.getByRole('alert')).toHaveTextContent('doesn’t look right')
    expect(api.forgotPassword).not.toHaveBeenCalled()
  })

  it('resets the password with the token from the reset link', async () => {
    const user = userEvent.setup()
    api.resetPassword.mockResolvedValue('Password updated. You can now sign in.')
    renderAuth('/auth?reset=reset-token-1')

    expect(await screen.findByRole('heading', { name: 'Choose a new password' })).toBeInTheDocument()
    await user.type(screen.getByLabelText('New password'), 'newsecret')
    await user.type(screen.getByLabelText('Confirm new password'), 'newsecret')
    await user.click(screen.getByRole('button', { name: 'Update password' }))

    expect(await screen.findByRole('status')).toHaveTextContent('Password updated')
    expect(api.resetPassword).toHaveBeenCalledWith({ token: 'reset-token-1', newPassword: 'newsecret' })

    await user.click(screen.getByRole('button', { name: 'Back to sign in' }))
    expect(screen.getByRole('heading', { name: 'Welcome back' })).toBeInTheDocument()
  })

  it('rejects a short or mismatched new password before calling the API', async () => {
    const user = userEvent.setup()
    renderAuth('/auth?reset=reset-token-1')

    await user.type(await screen.findByLabelText('New password'), 'short')
    await user.type(screen.getByLabelText('Confirm new password'), 'short')
    await user.click(screen.getByRole('button', { name: 'Update password' }))
    expect(screen.getByRole('alert')).toHaveTextContent('at least 8 characters')

    await user.clear(screen.getByLabelText('New password'))
    await user.type(screen.getByLabelText('New password'), 'longenough')
    await user.click(screen.getByRole('button', { name: 'Update password' }))
    expect(screen.getByRole('alert')).toHaveTextContent('don’t match')
    expect(api.resetPassword).not.toHaveBeenCalled()
  })

  it('shows the API error when the reset link is invalid', async () => {
    const user = userEvent.setup()
    api.resetPassword.mockRejectedValue(new Error('Invalid or expired reset link'))
    renderAuth('/auth?reset=expired-token')

    await user.type(await screen.findByLabelText('New password'), 'newsecret')
    await user.type(screen.getByLabelText('Confirm new password'), 'newsecret')
    await user.click(screen.getByRole('button', { name: 'Update password' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid or expired reset link')
  })
})
