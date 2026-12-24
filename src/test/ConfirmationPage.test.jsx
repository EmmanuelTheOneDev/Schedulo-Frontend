import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import ConfirmationPage from '../pages/ConfirmationPage.jsx'

const booking = {
  bookingId: 'clay-clinic-1',
  serviceName: 'Massage',
  providerName: 'Clay Clinic',
  providerPhoneNumber: '+234 801 234 5678',
  allocatedTime: { startMinute: 540, endMinute: 570 },
}

function renderConfirmation(state) {
  return render(
    <MemoryRouter initialEntries={[{ pathname: '/confirmation', state }]}>
      <Routes>
        <Route path="/confirmation" element={<ConfirmationPage />} />
        <Route path="/" element={<div>Home page</div>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('ConfirmationPage', () => {
  it('asks the user to find a provider when there is no booking state', () => {
    renderConfirmation(undefined)

    expect(screen.getByRole('heading', { name: 'No booking to show' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Find a provider' })).toHaveAttribute('href', '/')
  })

  it('renders the ticket and a pre-filled WhatsApp link when a phone number exists', () => {
    renderConfirmation({
      booking,
      day: 'MONDAY',
      customerName: 'Jordan Lee',
      description: 'First visit',
    })

    expect(screen.getByRole('heading', { name: 'You’re booked' })).toBeInTheDocument()
    expect(screen.getByText('clay-clinic-1')).toBeInTheDocument()
    const link = screen.getByRole('link', { name: 'Notify Clay Clinic on WhatsApp' })
    expect(link).toHaveAttribute('href', expect.stringContaining('https://wa.me/2348012345678?text='))
    const href = decodeURIComponent(link.getAttribute('href'))
    expect(href).toContain('New booking: Massage')
    expect(href).toContain('Customer: Jordan Lee')
    expect(href).toContain('When: Monday, 09:00 – 09:30')
    expect(href).toContain('Booking reference: clay-clinic-1')
    expect(href).toContain('Details: First visit')
  })

  it('omits the description line and disables WhatsApp when no phone number exists', () => {
    renderConfirmation({
      booking: { ...booking, providerPhoneNumber: null },
      day: 'MONDAY',
      customerName: 'Jordan Lee',
    })

    expect(screen.getByRole('button', { name: 'Notify on WhatsApp' })).toBeDisabled()
    expect(screen.getByText(/no phone number on file/i)).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /WhatsApp/i })).not.toBeInTheDocument()
  })
})
