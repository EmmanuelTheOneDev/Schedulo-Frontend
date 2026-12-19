import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api } from '../api.js'
import { DAY_ORDER, dayLabel, timeRange } from '../lib/time.js'
import Notice from '../components/Notice.jsx'

export default function BookPage() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const [chunks, setChunks] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [selected, setSelected] = useState(null)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError(null)
    setSelected(null)
    api
      .availability({ slug })
      .then((data) => {
        if (active) setChunks(data?.availableTimeChunks ?? [])
      })
      .catch((err) => {
        if (active) setError(err.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [slug])

  const byDay = useMemo(() => {
    const groups = new Map()
    for (const chunk of chunks) {
      if (!groups.has(chunk.day)) groups.set(chunk.day, [])
      groups.get(chunk.day).push(chunk)
    }
    return DAY_ORDER.filter((day) => groups.has(day)).map((day) => [day, groups.get(day)])
  }, [chunks])

  return (
    <section className="page">
      <p className="crumb">
        <Link to="/">Find a provider</Link> / <span>{slug}</span>
      </p>
      <h1 className="page__title">Pick a time with {slug}</h1>
      <p className="lede">Open slots are generated from the provider’s working hours and existing bookings.</p>

      <div className="booking">
        <div className="booking__slots">
          <Notice>{error}</Notice>
          {loading && <p className="helper">Loading available times…</p>}
          {!loading && !error && chunks.length === 0 && (
            <div className="empty">
              <p>No open slots right now.</p>
              <p className="helper">The provider may have no working hours set, or every slot is booked.</p>
            </div>
          )}
          {byDay.map(([day, dayChunks]) => (
            <section key={day} className="daygroup">
              <h2 className="daygroup__title">{dayLabel(day)}</h2>
              <div className="chips">
                {dayChunks.map((chunk) => {
                  const isSelected =
                    selected?.day === chunk.day &&
                    selected?.startMinute === chunk.startMinute &&
                    selected?.endMinute === chunk.endMinute
                  return (
                    <button
                      key={`${chunk.day}-${chunk.startMinute}`}
                      type="button"
                      className={isSelected ? 'chip chip--selected' : 'chip'}
                      aria-pressed={isSelected}
                      onClick={() => setSelected(chunk)}
                    >
                      {timeRange(chunk.startMinute, chunk.endMinute)}
                    </button>
                  )
                })}
              </div>
            </section>
          ))}
        </div>

        <BookingForm slug={slug} selected={selected} onBooked={(state) => navigate('/confirmation', { state })} />
      </div>
    </section>
  )
}

function BookingForm({ slug, selected, onBooked }) {
  const [form, setForm] = useState({ name: '', description: '' })
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  function change(event) {
    setForm({ ...form, [event.target.name]: event.target.value })
  }

  async function submit(event) {
    event.preventDefault()
    if (!selected) {
      setError('Pick an available time first.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      const booking = await api.bookMeeting({
        slug,
        day: selected.day,
        startMinute: selected.startMinute,
        endMinute: selected.endMinute,
        name: form.name,
        description: form.description,
      })
      onBooked({
        booking,
        day: selected.day,
        customerName: form.name,
        description: form.description,
      })
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="card form booking__form" onSubmit={submit}>
      <h2 className="card__title">Your details</h2>
      <Notice>{error}</Notice>
      <div className="selected-slot">
        {selected ? (
          <>
            <span className="selected-slot__label">Selected</span>
            <span>
              {dayLabel(selected.day)}, {timeRange(selected.startMinute, selected.endMinute)}
            </span>
          </>
        ) : (
          <span className="helper">No time selected yet.</span>
        )}
      </div>
      <label className="field">
        <span className="field__label">Your name</span>
        <input name="name" value={form.name} onChange={change} required />
      </label>
      <label className="field">
        <span className="field__label">What is this visit about?</span>
        <textarea
          name="description"
          rows={3}
          value={form.description}
          onChange={change}
          placeholder="First visit, lower back pain…"
          required
        />
      </label>
      <button className="button" type="submit" disabled={busy || !selected}>
        {busy ? 'Booking…' : 'Confirm booking'}
      </button>
    </form>
  )
}
