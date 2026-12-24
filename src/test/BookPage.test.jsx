import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import BookPage from '../pages/BookPage.jsx'
import { api } from '../api.js'

vi.mock('../api.js', () => ({
  api: { availability: vi.fn(), bookMeeting: vi.fn() },
}))

function renderBook() {
  return render(
    <MemoryRouter initialEntries={['/book/clay-clinic']}>
      <Routes>
        <Route path="/book/:slug" element={<BookPage />} />
        <Route
          path="/confirmation"
          element={
            <div>
              Confirmation page
              <span data-testid="state">{JSON.stringify(window.history.state)}</span>
            </div>
          }
        />
      </Routes>
    </MemoryRouter>,
  )
}

const slots = [
  { day: 'MONDAY', startMinute: 540, endMinute: 570 },
  { day: 'MONDAY', startMinute: 570, endMinute: 600 },
  { day: 'WEDNESDAY', startMinute: 600, endMinute: 630 },
]

describe('BookPage', () => {
  it('shows a loading message then the available days and slots', async () => {
    let resolve
    api.availability.mockReturnValue(new Promise((r) => (resolve = r)))
    renderBook()

    expect(screen.getByText('Loading available times…')).toBeInTheDocument()
    resolve({ availableTimeChunks: slots })

    expect(await screen.findByRole('tab', { name: /Mon/ })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: /Wed/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /09:00/ })).toBeInTheDocument()
    expect(api.availability).toHaveBeenCalledWith({ slug: 'clay-clinic' })
  })

  it('shows an error notice when availability fails', async () => {
    api.availability.mockRejectedValue(new Error('Provider not found'))
    renderBook()

    expect(await screen.findByRole('alert')).toHaveTextContent('Provider not found')
    expect(screen.queryByText('Loading available times…')).not.toBeInTheDocument()
  })

  it('shows the empty state when there are no open slots', async () => {
    api.availability.mockResolvedValue({ availableTimeChunks: [] })
    renderBook()

    expect(await screen.findByText('No open slots right now.')).toBeInTheDocument()
  })

  it('switches days and highlights the selected slot', async () => {
    const user = userEvent.setup()
    api.availability.mockResolvedValue({ availableTimeChunks: slots })
    renderBook()

    await user.click(await screen.findByRole('tab', { name: /Wed/ }))
    expect(screen.getByRole('button', { name: /10:00/ })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /09:00/ })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /10:00/ }))
    expect(screen.getByRole('button', { name: /10:00/ })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByText('10:00 – 10:30')).toBeInTheDocument()
  })

  it('requires a selected slot before submitting the form', async () => {
    api.availability.mockResolvedValue({ availableTimeChunks: slots })
    renderBook()
    await screen.findByRole('tab', { name: /Mon/ })

    expect(screen.getByRole('button', { name: 'Confirm booking' })).toBeDisabled()
  })

  it('books the selected slot and passes the booking state to confirmation', async () => {
    const user = userEvent.setup()
    api.availability.mockResolvedValue({ availableTimeChunks: slots })
    api.bookMeeting.mockResolvedValue({
      bookingId: 'clay-clinic-1',
      serviceName: 'Massage',
      providerName: 'Clay Clinic',
      allocatedTime: { startMinute: 540, endMinute: 570 },
    })
    renderBook()

    await user.click(await screen.findByRole('button', { name: /09:00/ }))
    await user.type(screen.getByLabelText('Your name'), 'Jordan Lee')
    await user.type(screen.getByLabelText('What is this visit about?'), 'First visit')
    await user.click(screen.getByRole('button', { name: 'Confirm booking' }))

    await waitFor(() => expect(screen.getByText('Confirmation page')).toBeInTheDocument())
    expect(api.bookMeeting).toHaveBeenCalledWith({
      slug: 'clay-clinic',
      day: 'MONDAY',
      startMinute: 540,
      endMinute: 570,
      name: 'Jordan Lee',
      description: 'First visit',
    })
  })

  it('shows the booking error when the slot cannot be booked', async () => {
    const user = userEvent.setup()
    api.availability.mockResolvedValue({ availableTimeChunks: slots })
    api.bookMeeting.mockRejectedValue(new Error('Time slot is already taken'))
    renderBook()

    await user.click(await screen.findByRole('button', { name: /09:00/ }))
    await user.type(screen.getByLabelText('Your name'), 'Jordan Lee')
    await user.type(screen.getByLabelText('What is this visit about?'), 'First visit')
    await user.click(screen.getByRole('button', { name: 'Confirm booking' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Time slot is already taken')
    expect(screen.getByRole('button', { name: 'Confirm booking' })).toBeEnabled()
  })
})
