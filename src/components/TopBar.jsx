import { Link, NavLink, useNavigate } from 'react-router-dom'
import { clearSession, readSession } from '../session.js'

export default function TopBar() {
  const navigate = useNavigate()
  const session = readSession()

  function signOut() {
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
        <NavLink to="/" end>
          Find a provider
        </NavLink>
        <NavLink to="/provider">For providers</NavLink>
        {session ? (
          <button type="button" className="linklike" onClick={signOut}>
            Sign out ({session.fullName?.split(' ')[0]})
          </button>
        ) : (
          <NavLink to="/auth">Sign in</NavLink>
        )}
      </nav>
    </header>
  )
}
