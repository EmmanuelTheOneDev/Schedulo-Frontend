import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

export default function HomePage() {
  const [slug, setSlug] = useState('')
  const navigate = useNavigate()

  function find(event) {
    event.preventDefault()
    const trimmed = slug.trim()
    if (trimmed) navigate(`/book/${encodeURIComponent(trimmed)}`)
  }

  return (
    <section className="home">
      <span className="home__orb home__orb--mint" aria-hidden="true" />
      <span className="home__orb home__orb--butter" aria-hidden="true" />

      <h1 className="home__title">Find your provider.</h1>
      <p className="lede">Enter the provider’s slug and pick a time that’s actually free.</p>

      <form className="search-card" onSubmit={find}>
        <label className="field">
          <span className="field__label">Provider slug</span>
          <input
            value={slug}
            onChange={(event) => setSlug(event.target.value)}
            placeholder="lagos-wellness"
            autoComplete="off"
          />
        </label>
        <button className="button" type="submit">
          Find times
        </button>
      </form>
    </section>
  )
}
