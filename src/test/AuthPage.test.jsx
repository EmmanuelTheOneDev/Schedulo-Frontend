import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import AuthPage from '../pages/AuthPage.jsx'
import { api } from '../api.js'
import { readSession } from '../session.js'

vi.mock('../api.js', () => ({
  api: { login: vi.fn(), register: vi.fn() },
}))

function renderAuth() {
  return render(
    <MemoryRouter initialEntries={['/auth']}>
      <Routes>
        <Route path="/auth" element={<AuthPage />} />
        <Route path="/dashboard" element={<div>Dashboard page</div>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('AuthPage', () => {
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
})
