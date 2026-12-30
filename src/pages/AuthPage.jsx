import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { api } from '../api.js'
import { saveSession } from '../session.js'
import { requestGoogleCode } from '../googleAuth.js'
import Notice from '../components/Notice.jsx'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

// Shared email check: format is validated on both auth forms, and the
// registration form also asks for the same address twice.
function emailProblem(email) {
  const value = email.trim()
  if (!value) return 'Email is required.'
  if (!EMAIL_PATTERN.test(value)) return 'That email doesn’t look right - check it for typos.'
  return null
}

export default function AuthPage() {
  const [mode, setMode] = useState('login')
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()
  const resetToken = searchParams.get('reset')

  // When a reset link is opened, the page switches to the "choose a new password" step.
  useEffect(() => {
    if (resetToken) setMode('reset')
  }, [resetToken])

  const titles = {
    login: 'Welcome back',
    register: 'Create your account',
    forgot: 'Reset your password',
    reset: 'Choose a new password',
  }
  const ledes = {
    login: 'Sign in to manage your booking page.',
    register: 'One account for booking and for running your own service.',
    forgot: 'Enter your account email and we’ll send you a reset link.',
    reset: 'Enter a new password for your Schedulo account.',
  }

  function leaveReset() {
    if (resetToken) {
      searchParams.delete('reset')
      setSearchParams(searchParams, { replace: true })
    }
  }

  return (
    <section className="page page--narrow">
      <h1 className="page__title">{titles[mode]}</h1>
      <p className="lede">{ledes[mode]}</p>

      {(mode === 'login' || mode === 'register') && (
        <>
          <div className="tabs" role="tablist" aria-label="Sign in or register">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              className={mode === 'login' ? 'tab tab--active' : 'tab'}
              onClick={() => setMode('login')}
            >
              Sign in
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              className={mode === 'register' ? 'tab tab--active' : 'tab'}
              onClick={() => setMode('register')}
            >
              Sign up
            </button>
          </div>

          <GoogleButton onDone={() => navigate('/dashboard')} />

          <div className="auth-divider" role="separator">
            <span>or use email</span>
          </div>
        </>
      )}

      {mode === 'login' && (
        <LoginForm
          onDone={() => navigate('/dashboard')}
          onForgot={() => setMode('forgot')}
        />
      )}
      {mode === 'register' && <RegisterForm onDone={() => navigate('/dashboard')} />}
      {mode === 'forgot' && <ForgotPasswordForm onBack={() => setMode('login')} />}
      {mode === 'reset' && (
        <ResetPasswordForm
          token={resetToken}
          onDone={() => {
            leaveReset()
            setMode('login')
          }}
        />
      )}
    </section>
  )
}

function GoogleButton({ onDone }) {
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  async function signIn() {
    setBusy(true)
    setError(null)
    try {
      const code = await requestGoogleCode()
      const user = await api.googleSignIn({ code })
      saveSession({ userId: user.userId, fullName: user.fullName })
      onDone()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <Notice>{error}</Notice>
      <button
        type="button"
        className="button button--google"
        onClick={signIn}
        disabled={busy}
      >
        {busy ? 'Connecting to Google…' : 'Continue with Google'}
      </button>
    </>
  )
}

function LoginForm({ onDone, onForgot }) {
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  function change(event) {
    setForm({ ...form, [event.target.name]: event.target.value })
  }

  async function submit(event) {
    event.preventDefault()
    const problem = emailProblem(form.email)
    if (problem) {
      setError(problem)
      return
    }
    setBusy(true)
    setError(null)
    try {
      const user = await api.login({ email: form.email.trim(), password: form.password })
      saveSession({ userId: user.userId, fullName: user.fullName })
      onDone()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="card form" onSubmit={submit} noValidate>
      <Notice>{error}</Notice>
      <label className="field">
        <span className="field__label">Email</span>
        <input name="email" type="email" value={form.email} onChange={change} required />
      </label>
      <label className="field">
        <span className="field__label">Password</span>
        <input name="password" type="password" value={form.password} onChange={change} required />
      </label>
      <button className="button" type="submit" disabled={busy}>
        {busy ? 'Signing in…' : 'Sign in'}
      </button>
      {onForgot && (
        <button type="button" className="linklike auth-forgot" onClick={onForgot}>
          Forgot password?
        </button>
      )}
    </form>
  )
}

function RegisterForm({ onDone }) {
  const [form, setForm] = useState({ fullName: '', email: '', confirmEmail: '', phoneNumber: '', password: '' })
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  function change(event) {
    setForm({ ...form, [event.target.name]: event.target.value })
  }

  async function submit(event) {
    event.preventDefault()
    const problem = emailProblem(form.email)
    if (problem) {
      setError(problem)
      return
    }
    if (form.email.trim().toLowerCase() !== form.confirmEmail.trim().toLowerCase()) {
      setError('The two email addresses don’t match.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      const user = await api.register({
        fullName: form.fullName,
        email: form.email.trim(),
        phoneNumber: form.phoneNumber,
        password: form.password,
      })
      saveSession({ userId: user.userId, fullName: user.fullName })
      onDone()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="card form" onSubmit={submit} noValidate>
      <Notice>{error}</Notice>
      <label className="field">
        <span className="field__label">Full name</span>
        <input name="fullName" value={form.fullName} onChange={change} required />
      </label>
      <label className="field">
        <span className="field__label">Email</span>
        <input name="email" type="email" value={form.email} onChange={change} required />
      </label>
      <div className="field">
        <label className="field__label" htmlFor="confirmEmail">
          Confirm email
        </label>
        <input
          id="confirmEmail"
          name="confirmEmail"
          type="email"
          value={form.confirmEmail}
          onChange={change}
          placeholder="Type it again"
          aria-describedby="confirmEmail-hint"
          required
        />
        <span className="field__hint" id="confirmEmail-hint">
          Booking notifications go to this address - make sure it’s correct.
        </span>
      </div>
      <div className="field">
        <label className="field__label" htmlFor="phoneNumber">
          Phone number
        </label>
        <input
          id="phoneNumber"
          name="phoneNumber"
          value={form.phoneNumber}
          onChange={change}
          placeholder="+234 801 234 5678"
          aria-describedby="phoneNumber-hint"
          required
        />
        <span className="field__hint" id="phoneNumber-hint">
          Used for WhatsApp booking alerts.
        </span>
      </div>
      <label className="field">
        <span className="field__label">Password</span>
        <input name="password" type="password" value={form.password} onChange={change} required />
      </label>
      <button className="button" type="submit" disabled={busy}>
        {busy ? 'Creating account…' : 'Create account'}
      </button>
    </form>
  )
}

function ForgotPasswordForm({ onBack }) {
  const [email, setEmail] = useState('')
  const [error, setError] = useState(null)
  const [message, setMessage] = useState(null)
  const [busy, setBusy] = useState(false)

  async function submit(event) {
    event.preventDefault()
    const problem = emailProblem(email)
    if (problem) {
      setError(problem)
      return
    }
    setBusy(true)
    setError(null)
    setMessage(null)
    try {
      const reply = await api.forgotPassword({ email: email.trim() })
      setMessage(typeof reply === 'string' ? reply : 'If an account exists for that email, a password reset link has been sent.')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="card form" onSubmit={submit} noValidate>
      <Notice>{error}</Notice>
      {message && <Notice tone="ok">{message}</Notice>}
      <label className="field">
        <span className="field__label">Email</span>
        <input
          name="email"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
      </label>
      <button className="button" type="submit" disabled={busy}>
        {busy ? 'Sending…' : 'Send reset link'}
      </button>
      <button type="button" className="linklike" onClick={onBack}>
        Back to sign in
      </button>
    </form>
  )
}

function ResetPasswordForm({ token, onDone }) {
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState(null)
  const [message, setMessage] = useState(null)
  const [busy, setBusy] = useState(false)

  async function submit(event) {
    event.preventDefault()
    if (!password) {
      setError('Password is required.')
      return
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }
    if (password !== confirm) {
      setError('The two passwords don’t match.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      await api.resetPassword({ token, newPassword: password })
      setMessage('Password updated. You can now sign in.')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  if (message) {
    return (
      <div className="card form">
        <Notice tone="ok">{message}</Notice>
        <button className="button" type="button" onClick={onDone}>
          Back to sign in
        </button>
      </div>
    )
  }

  return (
    <form className="card form" onSubmit={submit} noValidate>
      <Notice>{error}</Notice>
      <label className="field">
        <span className="field__label">New password</span>
        <input
          name="newPassword"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
        />
      </label>
      <label className="field">
        <span className="field__label">Confirm new password</span>
        <input
          name="confirmPassword"
          type="password"
          value={confirm}
          onChange={(event) => setConfirm(event.target.value)}
          required
        />
      </label>
      <button className="button" type="submit" disabled={busy}>
        {busy ? 'Saving…' : 'Update password'}
      </button>
    </form>
  )
}
