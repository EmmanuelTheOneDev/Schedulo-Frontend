export default function AboutPage() {
  return (
    <section className="page page--narrow">
      <h1 className="page__title">About Schedulo</h1>
      <p className="lede">
        Schedulo gives service providers a simple booking page and gives their customers a
        one-step way to claim an open slot.
      </p>

      <div className="card about-card">
        <h2 className="card__title">How it works</h2>
        <ol className="about-list">
          <li>Providers publish a service, working hours and slot length.</li>
          <li>Customers find the provider by slug and book an open time.</li>
          <li>Confirmed appointments show up on the provider’s dashboard, ready for the week.</li>
        </ol>
      </div>
    </section>
  )
}
