import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Ticket from '../components/Ticket.jsx'

export default function HomePage() {
  const [slug, setSlug] = useState('')
  const navigate = useNavigate()

  function find(event) {
    event.preventDefault()
    const trimmed = slug.trim()
    if (trimmed) navigate(`/book/${encodeURIComponent(trimmed)}`)
  }

  return (
    <section className="hero">
      <div className="hero__copy">
        <h1 className="hero__title">
          Book the slot. Skip the <span className="nowrap">back-and-forth</span>.
        </h1>
        <p className="lede">
          Find a provider, pick a time that’s actually free, and get it confirmed on the spot.
        </p>

        <form className="search" onSubmit={find}>
          <label className="field">
            <span className="field__label">Provider slug</span>
            <div className="search__row">
              <input
                value={slug}
                onChange={(event) => setSlug(event.target.value)}
                placeholder="lagos-wellness"
                autoComplete="off"
              />
              <button className="button" type="submit">
                Find times
              </button>
            </div>
          </label>
        </form>

        <p className="helper">
          Run a service? <Link to="/provider">Set up your booking page</Link>.
        </p>
      </div>

      <div className="hero__aside" aria-hidden="true">
        <span className="clay-orb clay-orb--mint" />
        <span className="clay-orb clay-orb--butter" />
        <Ticket
          bookingId="LAGOS-WELLNESS-8F3A"
          serviceName="Deep tissue massage"
          providerName="Lagos Wellness"
          day="MONDAY"
          startMinute={540}
          endMinute={600}
          customerName="Jordan Lee"
        />
      </div>
    </section>
  )
}
