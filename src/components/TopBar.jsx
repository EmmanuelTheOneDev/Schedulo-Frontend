import { Link, NavLink, useNavigate } from 'react-router-dom'
import { api } from '../api.js'
import { clearSession, readSession } from '../session.js'

export default function TopBar() {
  const navigate = useNavigate()
  const session = readSession()

  async function signOut() {
    // ADDED for Google Sign-In: clear the HttpOnly session cookie on the backend,
    // then drop the display-only local session.
    try {
      await api.logout()
    } catch {
      // Even if the API is unreachable, always clear the local display session.
    }
    clearSession()
    navigate('/')
    window.location.reload()
  }

  return (
    <header className="topbar">
      <Link to="/" className="wordmark">
        Schedulo<span className="wordmark__dot">.</span>
      </Link>
      <nav className="topbar__nav" aria-label="Main">
        <NavLink to="/about">About us</NavLink>
        {session && <NavLink to="/dashboard">Dashboard</NavLink>}
        {session ? (
          <button type="button" className="linklike" onClick={signOut}>
            Sign out ({session.fullName?.split(' ')[0]})
          </button>
        ) : (
          <NavLink to="/auth">Sign in / Sign up</NavLink>
        )}
      </nav>
    </header>
  )
}
