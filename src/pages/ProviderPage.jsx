import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api.js'
import { readSession } from '../session.js'
import { toMinutes } from '../lib/time.js'
import Notice from '../components/Notice.jsx'

export default function ProviderPage() {
  const session = readSession()

  if (!session) {
    return (
      <section className="page page--narrow">
        <h1 className="page__title">Your booking page</h1>
        <p className="lede">Sign in first, then you can publish and manage your service here.</p>
        <Link className="button" to="/auth">
          Sign in or create an account
        </Link>
      </section>
    )
  }

  const userId = session.userId

  return (
    <section className="page page--narrow">
      <h1 className="page__title">Your booking page</h1>
      <p className="lede">Signed in as {session.fullName}. Published details go live immediately.</p>

      <CreateServiceCard userId={userId} />

      <div className="stack">
        <UpdateCard
          title="Working hours"
          hint="Applies to every day of the week in this backend."
          fields={[
            { name: 'from', label: 'Opens', type: 'time', defaultValue: '09:00' },
            { name: 'to', label: 'Closes', type: 'time', defaultValue: '17:00' },
          ]}
          submitLabel="Save hours"
          onSubmit={(values) =>
            api.updateWorkingTime({
              userId,
              rangeStartMinute: toMinutes(values.from),
              rangeEndMinute: toMinutes(values.to),
            })
          }
        />
        <UpdateCard
          title="Slot length"
          hint="How long each appointment runs, in minutes."
          fields={[{ name: 'durationInMinutes', label: 'Minutes per slot', type: 'number', defaultValue: 30 }]}
          submitLabel="Save slot length"
          onSubmit={(values) =>
            api.updateTimeChunk({ userId, durationInMinutes: Number(values.durationInMinutes) })
          }
        />
        <UpdateCard
          title="Price per slot"
          fields={[{ name: 'price', label: 'Price', type: 'number', step: '0.01', defaultValue: '0' }]}
          submitLabel="Save price"
          onSubmit={(values) => api.updatePrice({ userId, price: values.price })}
        />
        <UpdateCard
          title="Service name"
          fields={[{ name: 'serviceName', label: 'Service name', type: 'text', defaultValue: '' }]}
          submitLabel="Save service name"
          onSubmit={(values) => api.updateServiceName({ userId, serviceName: values.serviceName })}
        />
        <UpdateCard
          title="Business name"
          hint="Changing this regenerates your public slug."
          fields={[{ name: 'businessName', label: 'Business name', type: 'text', defaultValue: '' }]}
          submitLabel="Save business name"
          onSubmit={(values) => api.updateBusinessName({ userId, businessName: values.businessName })}
        />
      </div>
    </section>
  )
}

function CreateServiceCard({ userId }) {
  const storageKey = `schedulo.slug.${userId}`
  const [createdSlug, setCreatedSlug] = useState(() => localStorage.getItem(storageKey))
  const [form, setForm] = useState({
    businessName: '',
    serviceName: '',
    durationInMinutes: 30,
    price: '0',
    from: '09:00',
    to: '17:00',
  })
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
      const result = await api.createService({
        userId,
        businessName: form.businessName,
        serviceName: form.serviceName,
        durationInMinutes: Number(form.durationInMinutes),
        price: form.price,
        rangeStartMinute: toMinutes(form.from),
        rangeEndMinute: toMinutes(form.to),
      })
      localStorage.setItem(storageKey, result.slug)
      setCreatedSlug(result.slug)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  if (createdSlug) {
    return (
      <div className="card created">
        <h2 className="card__title">Your booking link is live</h2>
        <p className="helper">Share this slug with customers:</p>
        <code className="created__slug">{createdSlug}</code>
        <Link className="button button--small" to={`/book/${createdSlug}`}>
          Open your booking page
        </Link>
      </div>
    )
  }

  return (
    <form className="card form" onSubmit={submit}>
      <h2 className="card__title">Publish your service</h2>
      <p className="helper">
        One service per account in this backend. You can change the details below afterwards.
      </p>
      <Notice>{error}</Notice>
      <label className="field">
        <span className="field__label">Business name</span>
        <input name="businessName" value={form.businessName} onChange={change} required />
      </label>
      <label className="field">
        <span className="field__label">Service name</span>
        <input name="serviceName" value={form.serviceName} onChange={change} required />
      </label>
      <div className="fieldrow">
        <label className="field">
          <span className="field__label">Minutes per slot</span>
          <input
            name="durationInMinutes"
            type="number"
            min="1"
            value={form.durationInMinutes}
            onChange={change}
            required
          />
        </label>
        <label className="field">
          <span className="field__label">Price</span>
          <input name="price" type="number" min="0" step="0.01" value={form.price} onChange={change} required />
        </label>
      </div>
      <div className="fieldrow">
        <label className="field">
          <span className="field__label">Opens</span>
          <input name="from" type="time" value={form.from} onChange={change} required />
        </label>
        <label className="field">
          <span className="field__label">Closes</span>
          <input name="to" type="time" value={form.to} onChange={change} required />
        </label>
      </div>
      <button className="button" type="submit" disabled={busy}>
        {busy ? 'Publishing…' : 'Publish service'}
      </button>
    </form>
  )
}

function UpdateCard({ title, hint, fields, submitLabel, onSubmit }) {
  const [values, setValues] = useState(() =>
    Object.fromEntries(fields.map((field) => [field.name, field.defaultValue ?? ''])),
  )
  const [error, setError] = useState(null)
  const [message, setMessage] = useState(null)
  const [busy, setBusy] = useState(false)

  function change(event) {
    setValues({ ...values, [event.target.name]: event.target.value })
  }

  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    setError(null)
    setMessage(null)
    try {
      const result = await onSubmit(values)
      setMessage(result?.updatedSlug ? `Saved. New slug: ${result.updatedSlug}` : 'Saved.')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="card form form--compact" onSubmit={submit}>
      <h2 className="card__title">{title}</h2>
      {hint && <p className="helper">{hint}</p>}
      <Notice>{error}</Notice>
      <Notice tone="ok">{message}</Notice>
      <div className="fieldrow">
        {fields.map((field) => (
          <label className="field" key={field.name}>
            <span className="field__label">{field.label}</span>
            <input
              name={field.name}
              type={field.type}
              step={field.step}
              value={values[field.name]}
              onChange={change}
              required
            />
          </label>
        ))}
      </div>
      <button className="button button--small" type="submit" disabled={busy}>
        {busy ? 'Saving…' : submitLabel}
      </button>
    </form>
  )
}
