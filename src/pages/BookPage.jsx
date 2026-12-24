import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api } from '../api.js'
import { DAY_ORDER, clock, dayLabel, timeRange } from '../lib/time.js'
import Notice from '../components/Notice.jsx'
import AiIntake from '../components/AiIntake.jsx'

export default function BookPage() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const [chunks, setChunks] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [selectedDay, setSelectedDay] = useState(null)
  const [selected, setSelected] = useState(null)
  const [aiOpen, setAiOpen] = useState(false)
  const [prefill, setPrefill] = useState(null)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError(null)
    setSelected(null)
    setSelectedDay(null)
    api
      .availability({ slug })
      .then((data) => {
        if (!active) return
        const openChunks = data?.availableTimeChunks ?? []
        setChunks(openChunks)
        // Pick the first open day together with the chunks so the time grid
        // renders in the same pass instead of flashing an empty day.
        const firstDay = DAY_ORDER.find((day) => openChunks.some((chunk) => chunk.day === day))
        setSelectedDay(firstDay ?? null)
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

  useEffect(() => {
    if (byDay.length > 0 && !byDay.some(([day]) => day === selectedDay)) {
      setSelectedDay(byDay[0][0])
    }
  }, [byDay, selectedDay])

  const dayChunks = byDay.find(([day]) => day === selectedDay)?.[1] ?? []

  // The AI only proposes a real slot; the customer still reviews and confirms in BookingForm.
  function handleAiSelect(slot, brief) {
    setSelected(slot)
    setSelectedDay(slot?.day ?? null)
    setPrefill({
      name: brief?.customerName ?? '',
      description: brief?.visitReason ?? '',
    })
    setAiOpen(false)
  }

  return (
    <section className="page">
      <p className="crumb">
        <Link to="/">Find a provider</Link> / <span>{slug}</span>
      </p>
      <header className="book-head">
        <h1 className="page__title">Book with {slug}</h1>
        <p className="lede">Pick a day, choose a time, add your details.</p>
      </header>

      {!aiOpen && (
        <div className="ai-entry card">
          <div className="ai-entry__copy">
            <span className="ai-entry__orb" aria-hidden="true">
              ✨
            </span>
            <div>
              <h2 className="ai-entry__title">Not sure where to start?</h2>
              <p className="ai-entry__hint">
                Chat with Schedulo AI to build a short brief and find a real open time.
              </p>
            </div>
          </div>
          <button type="button" className="button" onClick={() => setAiOpen(true)}>
            Ask Schedulo AI
          </button>
        </div>
      )}

      {aiOpen ? (
        <AiIntake slug={slug} onSelectSlot={handleAiSelect} onClose={() => setAiOpen(false)} />
      ) : (
        <div className="booking">
          <section className="booking-panel card">
            <h2 className="card__title">
              <span className="step">1</span> Pick a time
            </h2>
            <Notice>{error}</Notice>
            {loading && <p className="helper">Loading available times…</p>}
            {!loading && !error && chunks.length === 0 && (
              <div className="empty">
                <p>No open slots right now.</p>
                <p className="helper">The provider may have no working hours set, or every slot is booked.</p>
              </div>
            )}

            {byDay.length > 0 && (
              <>
                <div className="dayrail" role="tablist" aria-label="Days with open slots">
                  {byDay.map(([day, daySlots]) => (
                    <button
                      key={day}
                      type="button"
                      role="tab"
                      aria-selected={day === selectedDay}
                      className={day === selectedDay ? 'daytab daytab--active' : 'daytab'}
                      onClick={() => setSelectedDay(day)}
                    >
                      <span className="daytab__name">{dayLabel(day).slice(0, 3)}</span>
                      <span className="daytab__count">{daySlots.length}</span>
                    </button>
                  ))}
                </div>

                <div className="timegrid">
                  {dayChunks.map((chunk) => {
                    const isSelected =
                      selected?.day === chunk.day &&
                      selected?.startMinute === chunk.startMinute &&
                      selected?.endMinute === chunk.endMinute
                    return (
                      <button
                        key={`${chunk.day}-${chunk.startMinute}`}
                        type="button"
                        className={isSelected ? 'slot slot--selected' : 'slot'}
                        aria-pressed={isSelected}
                        onClick={() => setSelected(chunk)}
                      >
                        <span className="slot__start">{clock(chunk.startMinute)}</span>
                        <span className="slot__end">to {clock(chunk.endMinute)}</span>
                      </button>
                    )
                  })}
                </div>
              </>
            )}
          </section>

          <BookingForm
            slug={slug}
            selected={selected}
            initial={prefill}
            onBooked={(state) => navigate('/confirmation', { state })}
          />
        </div>
      )}
    </section>
  )
}

function BookingForm({ slug, selected, initial, onBooked }) {
  const [form, setForm] = useState(() => ({
    name: initial?.name ?? '',
    description: initial?.description ?? '',
  }))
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
    <aside className="booking-summary card">
      <h2 className="card__title">
        <span className="step">2</span> Your details
      </h2>

      <div className="summary-slip">
        <div className="summary-row">
          <span>Day</span>
          <strong>{selected ? dayLabel(selected.day) : 'Not picked'}</strong>
        </div>
        <div className="summary-row">
          <span>Time</span>
          <strong>{selected ? timeRange(selected.startMinute, selected.endMinute) : 'Not picked'}</strong>
        </div>
      </div>

      <form className="form" onSubmit={submit}>
        <Notice>{error}</Notice>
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
    </aside>
  )
}
