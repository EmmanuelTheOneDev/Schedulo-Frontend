import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api.js'
import { saveSession } from '../session.js'
import Notice from '../components/Notice.jsx'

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
          Create account
        </button>
      </div>

      {mode === 'login' ? (
        <LoginForm onDone={() => navigate('/provider')} />
      ) : (
        <RegisterForm onDone={() => navigate('/provider')} />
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
    setBusy(true)
    setError(null)
    try {
      const user = await api.login(form)
      saveSession({ userId: user.userId, fullName: user.fullName })
      onDone()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="card form" onSubmit={submit}>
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
  const [form, setForm] = useState({ fullName: '', email: '', phoneNumber: '', password: '' })
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  function change(event) {
    setForm({ ...form, [event.target.name]: event.target.value })
  }

  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const user = await api.register(form)
      saveSession({ userId: user.userId, fullName: user.fullName })
      onDone()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="card form" onSubmit={submit}>
      <Notice>{error}</Notice>
      <label className="field">
        <span className="field__label">Full name</span>
        <input name="fullName" value={form.fullName} onChange={change} required />
      </label>
      <label className="field">
        <span className="field__label">Email</span>
        <input name="email" type="email" value={form.email} onChange={change} required />
      </label>
      <label className="field">
        <span className="field__label">Phone number</span>
        <input
          name="phoneNumber"
          value={form.phoneNumber}
          onChange={change}
          placeholder="+234 801 234 5678"
          required
        />
        <span className="field__hint">Used for WhatsApp booking alerts.</span>
      </label>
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
