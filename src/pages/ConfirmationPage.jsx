import { Link, useLocation } from 'react-router-dom'
import Ticket from '../components/Ticket.jsx'
import { dayLabel, timeRange } from '../lib/time.js'

export default function ConfirmationPage() {
  const { state } = useLocation()

  if (!state?.booking) {
    return (
      <section className="page page--narrow">
        <h1 className="page__title">No booking to show</h1>
        <p className="lede">This page appears right after you confirm a booking.</p>
        <Link className="button" to="/">
          Find a provider
        </Link>
      </section>
    )
  }

  const { booking, day, customerName, description } = state
  const { bookingId, serviceName, providerName, providerPhoneNumber, allocatedTime } = booking

  const message = [
    `New booking: ${serviceName}`,
    `Customer: ${customerName}`,
    `When: ${dayLabel(day)}, ${timeRange(allocatedTime?.startMinute, allocatedTime?.endMinute)}`,
    `Booking reference: ${bookingId}`,
    description ? `Details: ${description}` : null,
  ]
    .filter(Boolean)
    .join('\n')

  const phoneDigits = (providerPhoneNumber ?? '').replace(/\D/g, '')
  const whatsappLink = phoneDigits
    ? `https://wa.me/${phoneDigits}?text=${encodeURIComponent(message)}`
    : null

  return (
    <section className="page page--narrow">
      <h1 className="page__title">You’re booked</h1>
      <p className="lede">Keep the reference below. The provider has been notified.</p>

      <Ticket
        bookingId={bookingId}
        serviceName={serviceName}
        providerName={providerName}
        day={day}
        startMinute={allocatedTime?.startMinute}
        endMinute={allocatedTime?.endMinute}
        customerName={customerName}
      />

      <div className="actions">
        {whatsappLink ? (
          <a className="button button--whatsapp" href={whatsappLink} target="_blank" rel="noreferrer">
            Notify {providerName} on WhatsApp
          </a>
        ) : (
          <>
            <button className="button" type="button" disabled>
              Notify on WhatsApp
            </button>
            <p className="helper">This provider has no phone number on file, so there’s no WhatsApp contact.</p>
          </>
        )}
        <p className="helper">
          Email confirmation is sent by the backend automatically. The WhatsApp button just opens a
          pre-filled chat so you can send it yourself.
        </p>
      </div>
    </section>
  )
}
