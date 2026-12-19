import { dayLabel, timeRange } from '../lib/time.js'

// The confirmation renders as an appointment slip: one solid panel for the
// details, then a perforated stub that carries the booking id.
export default function Ticket({ bookingId, serviceName, providerName, day, startMinute, endMinute, customerName }) {
  return (
    <article className="ticket">
      <div className="ticket__panel">
        <div className="ticket__head">
          <span className="ticket__brand">Schedulo</span>
          <span className="ticket__stamp">Confirmed</span>
        </div>
        <p className="ticket__service">{serviceName}</p>
        <p className="ticket__provider">with {providerName}</p>

        <dl className="ticket__grid">
          <div>
            <dt>Day</dt>
            <dd>{dayLabel(day)}</dd>
          </div>
          <div>
            <dt>Time</dt>
            <dd>{timeRange(startMinute, endMinute)}</dd>
          </div>
          <div>
            <dt>Booked for</dt>
            <dd>{customerName}</dd>
          </div>
        </dl>
      </div>

      <div className="ticket__stub">
        <span className="ticket__stub-label">Booking reference</span>
        <code className="ticket__id">{bookingId}</code>
      </div>
    </article>
  )
}
