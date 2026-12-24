import { render, screen } from '@testing-library/react'
import Ticket from '../components/Ticket.jsx'

describe('Ticket', () => {
  it('renders booking details and the reference stub', () => {
    render(
      <Ticket
        bookingId="clay-clinic-1"
        serviceName="Massage"
        providerName="Clay Clinic"
        day="MONDAY"
        startMinute={540}
        endMinute={570}
        customerName="Jordan Lee"
      />,
    )

    expect(screen.getByText('Confirmed')).toBeInTheDocument()
    expect(screen.getByText('Massage')).toBeInTheDocument()
    expect(screen.getByText('with Clay Clinic')).toBeInTheDocument()
    expect(screen.getByText('Monday')).toBeInTheDocument()
    expect(screen.getByText('09:00 – 09:30')).toBeInTheDocument()
    expect(screen.getByText('Jordan Lee')).toBeInTheDocument()
    expect(screen.getByText('clay-clinic-1')).toBeInTheDocument()
  })
})
