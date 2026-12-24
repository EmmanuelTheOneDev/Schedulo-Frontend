import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api.js'
import { saveSession } from '../session.js'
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
  const navigate = useNavigate()

  return (
    <section className="page page--narrow">
      <h1 className="page__title">{mode === 'login' ? 'Welcome back' : 'Create your account'}</h1>
      <p className="lede">
        {mode === 'login'
          ? 'Sign in to manage your booking page.'
          : 'One account for booking and for running your own service.'}
      </p>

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

      {mode === 'login' ? (
        <LoginForm onDone={() => navigate('/dashboard')} />
      ) : (
        <RegisterForm onDone={() => navigate('/dashboard')} />
      )}
    </section>
  )
}

function LoginForm({ onDone }) {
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
