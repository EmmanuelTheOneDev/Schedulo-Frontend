import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api.js'
import { readSession } from '../session.js'
import { DAY_ORDER, clock, dayLabel, timeRange } from '../lib/time.js'
import Notice from '../components/Notice.jsx'

export default function ProviderPage() {
  const session = readSession()

  if (!session) {
    return (
      <section className="page page--narrow">
        <h1 className="page__title">Your dashboard</h1>
        <p className="lede">Sign in first, then you can manage your service and see your appointments.</p>
        <Link className="button" to="/auth">
          Sign in or create an account
        </Link>
      </section>
    )
  }

  return <Dashboard userId={session.userId} fullName={session.fullName} />
}

function Dashboard({ userId, fullName }) {
  const [details, setDetails] = useState(null)
  const [bookings, setBookings] = useState([])
  const [state, setState] = useState('loading') // loading | ready | missing
  const [error, setError] = useState(null)

  const load = useCallback(async () => {
    setError(null)
    try {
      const [providerDetails, providerBookings] = await Promise.all([
        api.providerDetails(userId),
        api.providerBookings(userId),
      ])
      setDetails(providerDetails)
      setBookings(providerBookings ?? [])
      setState('ready')
    } catch (err) {
      if (/does not exist/i.test(err.message)) {
        setState('missing')
      } else {
        setError(err.message)
        setState('ready')
      }
    }
  }, [userId])

  useEffect(() => {
    load()
  }, [load])

  if (state === 'loading') {
    return (
      <section className="page page--narrow">
        <h1 className="page__title">Your dashboard</h1>
        <p className="helper">Loading…</p>
      </section>
    )
  }

  if (state === 'missing') {
    return (
      <section className="page page--narrow">
        <h1 className="page__title">Your dashboard</h1>
        <p className="lede">Hi {fullName.split(' ')[0]} - publish your service to get a booking page.</p>
        <CreateServiceCard userId={userId} onCreated={load} />
      </section>
    )
  }

  const grouped = DAY_ORDER.map((day) => [day, bookings.filter((booking) => booking.day === day)]).filter(
    ([, dayBookings]) => dayBookings.length > 0,
  )

  return (
    <section className="page page--narrow">
      <header className="dash-head">
        <div>
          <h1 className="page__title">{details?.businessName}</h1>
          <p className="lede">
            {details?.serviceName} · {details?.chunkDuration} min slots
            {details?.pricePerChunk != null ? ` · ${details.pricePerChunk} per slot` : ''}
          </p>
        </div>
        {details?.slug && (
          <Link className="button button--small" to={`/book/${details.slug}`}>
            Open booking page
          </Link>
        )}
      </header>

      <div className="dash-stats">
        <div className="stat">
          <span className="stat__value">{bookings.length}</span>
          <span className="stat__label">confirmed appointments</span>
        </div>
        <div className="stat">
          <span className="stat__value">{grouped.length}</span>
          <span className="stat__label">days with bookings</span>
        </div>
        {details?.slug && (
          <div className="stat stat--wide">
            <span className="stat__label">Booking link</span>
            <code className="stat__slug">{details.slug}</code>
          </div>
        )}
      </div>

      <Notice>{error}</Notice>

      <h2 className="dash-title">This week</h2>
      <div className="card week-card">
        {grouped.length === 0 && <p className="helper">No appointments yet - they’ll show up here when someone books.</p>}
        {grouped.map(([day, dayBookings]) => (
          <section className="weekday" key={day}>
            <h3 className="weekday__name">{dayLabel(day)}</h3>
            <ul className="appointment-list">
              {dayBookings.map((booking) => (
                <li className="appointment" key={booking.bookingId}>
                  <span className="appointment__time">
                    {clock(booking.startMinute)} – {clock(booking.endMinute)}
                  </span>
                  <div className="appointment__body">
                    <strong>{booking.customerName}</strong>
                    {booking.description && <span className="appointment__note">{booking.description}</span>}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <h2 className="dash-title">Settings</h2>
      <div className="stack">
        <UpdateCard
          title="Working hours"
          hint="Applies to every day of the week in this backend."
          fields={[
            { name: 'from', label: 'Opens', type: 'time', defaultValue: '09:00' },
            { name: 'to', label: 'Closes', type: 'time', defaultValue: '17:00' },
          ]}
          submitLabel="Save hours"
          onSubmit={async (values) => {
            const result = await api.updateWorkingTime({
              userId,
              rangeStartMinute: toMinutes(values.from),
              rangeEndMinute: toMinutes(values.to),
            })
            await load()
            return result
          }}
        />
        <UpdateCard
          title="Slot length"
          hint="How long each appointment runs, in minutes."
          fields={[{ name: 'durationInMinutes', label: 'Minutes per slot', type: 'number', defaultValue: 30 }]}
          submitLabel="Save slot length"
          onSubmit={async (values) => {
            const result = await api.updateTimeChunk({ userId, durationInMinutes: Number(values.durationInMinutes) })
            await load()
            return result
          }}
        />
        <UpdateCard
          title="Price per slot"
          fields={[{ name: 'price', label: 'Price', type: 'number', step: '0.01', defaultValue: '0' }]}
          submitLabel="Save price"
          onSubmit={async (values) => {
            const result = await api.updatePrice({ userId, price: values.price })
            await load()
            return result
          }}
        />
        <UpdateCard
          title="Service name"
          fields={[{ name: 'serviceName', label: 'Service name', type: 'text', defaultValue: '' }]}
          submitLabel="Save service name"
          onSubmit={async (values) => {
            const result = await api.updateServiceName({ userId, serviceName: values.serviceName })
            await load()
            return result
          }}
        />
        <UpdateCard
          title="Business name"
          hint="Changing this regenerates your public slug."
          fields={[{ name: 'businessName', label: 'Business name', type: 'text', defaultValue: '' }]}
          submitLabel="Save business name"
          onSubmit={async (values) => {
            const result = await api.updateBusinessName({ userId, businessName: values.businessName })
            await load()
            return result
          }}
        />
      </div>
    </section>
  )
}

function toMinutes(timeValue) {
  if (!timeValue) return 0
  const [hours, minutes] = timeValue.split(':').map(Number)
  return hours * 60 + minutes
}

function CreateServiceCard({ userId, onCreated }) {
  const storageKey = `schedulo.slug.${userId}`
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
      await onCreated?.()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="card form" onSubmit={submit} aria-label="Publish your service form">
      <h2 className="card__title">Publish your service</h2>
      <p className="helper">One service per account in this backend. You can change the details afterwards.</p>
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
          <input name="durationInMinutes" type="number" min="1" value={form.durationInMinutes} onChange={change} required />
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
    <form className="card form form--compact" onSubmit={submit} aria-label={`${title} settings form`}>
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
