import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import TopBar from '../components/TopBar.jsx'
import { saveSession } from '../session.js'

function renderTopBar() {
  return render(
    <MemoryRouter>
      <TopBar />
    </MemoryRouter>,
  )
}

describe('TopBar', () => {
  it('shows About us and Sign in / Sign up when signed out', () => {
    renderTopBar()

    expect(screen.getByRole('link', { name: /schedulo/i })).toHaveAttribute('href', '/')
    expect(screen.getByRole('link', { name: 'About us' })).toHaveAttribute('href', '/about')
    expect(screen.getByRole('link', { name: 'Sign in / Sign up' })).toHaveAttribute('href', '/auth')
    expect(screen.queryByRole('link', { name: 'Dashboard' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /sign out/i })).not.toBeInTheDocument()
  })

  it('shows Dashboard and Sign out with the first name when signed in', () => {
    saveSession({ userId: 'user-1', fullName: 'Jordan Lee' })
    renderTopBar()

    expect(screen.getByRole('link', { name: 'Dashboard' })).toHaveAttribute('href', '/dashboard')
    expect(screen.getByRole('button', { name: 'Sign out (Jordan)' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Sign in / Sign up' })).not.toBeInTheDocument()
  })

  it('clears the session and reloads on sign out', async () => {
    const user = userEvent.setup()
    saveSession({ userId: 'user-1', fullName: 'Jordan Lee' })
    // jsdom does not implement location.reload; stub it to observe the call.
    const reload = vi.fn()
    const originalLocation = window.location
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { ...window.location, reload },
    })

    try {
      renderTopBar()
      await user.click(screen.getByRole('button', { name: 'Sign out (Jordan)' }))

      expect(localStorage.getItem('schedulo.session')).toBeNull()
      expect(reload).toHaveBeenCalledTimes(1)
    } finally {
      Object.defineProperty(window, 'location', { configurable: true, value: originalLocation })
    }
  })
})
