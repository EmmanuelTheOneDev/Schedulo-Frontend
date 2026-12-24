import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import ProviderPage from '../pages/ProviderPage.jsx'
import { api } from '../api.js'
import { saveSession } from '../session.js'

vi.mock('../api.js', () => ({
  api: {
    providerDetails: vi.fn(),
    providerBookings: vi.fn(),
    createService: vi.fn(),
    updateWorkingTime: vi.fn(),
    updateTimeChunk: vi.fn(),
    updatePrice: vi.fn(),
    updateServiceName: vi.fn(),
    updateBusinessName: vi.fn(),
  },
}))

const details = {
  userId: 'user-1',
  businessName: 'Clay Clinic',
  slug: 'clay-clinic',
  serviceName: 'Massage',
  chunkDuration: 30,
  pricePerChunk: 5000,
}

const bookings = [
  {
    bookingId: 'b-1',
    day: 'MONDAY',
    startMinute: 540,
    endMinute: 570,
    customerName: 'Jordan Lee',
    description: 'First visit',
  },
  {
    bookingId: 'b-2',
    day: 'MONDAY',
    startMinute: 600,
    endMinute: 630,
    customerName: 'Ada Okafor',
  },
  {
    bookingId: 'b-3',
    day: 'WEDNESDAY',
    startMinute: 570,
    endMinute: 600,
    customerName: 'Segun Swims',
  },
]

function renderDashboard() {
  return render(
    <MemoryRouter>
      <ProviderPage />
    </MemoryRouter>,
  )
}

function signedIn() {
  saveSession({ userId: 'user-1', fullName: 'Jordan Lee' })
}

function mockReady() {
  api.providerDetails.mockResolvedValue(details)
  api.providerBookings.mockResolvedValue(bookings)
}

describe('ProviderPage', () => {
  it('prompts sign-in when there is no session', () => {
    renderDashboard()

    expect(screen.getByRole('heading', { name: 'Your dashboard' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Sign in or create an account' })).toHaveAttribute('href', '/auth')
    expect(api.providerDetails).not.toHaveBeenCalled()
  })

  it('shows a loading state before data arrives', () => {
    signedIn()
    api.providerDetails.mockReturnValue(new Promise(() => {}))
    api.providerBookings.mockReturnValue(new Promise(() => {}))
    renderDashboard()

    expect(screen.getByText('Loading…')).toBeInTheDocument()
  })

  it('renders settings, stats and appointments grouped by day', async () => {
    signedIn()
    mockReady()
    renderDashboard()

    expect(await screen.findByRole('heading', { name: 'Clay Clinic' })).toBeInTheDocument()
    expect(screen.getByText(/Massage · 30 min slots · 5000 per slot/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Open booking page' })).toHaveAttribute('href', '/book/clay-clinic')
    expect(screen.getByText('clay-clinic')).toBeInTheDocument()
    expect(screen.getByText('3')).toBeInTheDocument()
    expect(screen.getByText('2')).toBeInTheDocument()
    expect(screen.getAllByRole('heading', { name: 'Monday' })).toHaveLength(1)
    expect(screen.getByRole('heading', { name: 'Wednesday' })).toBeInTheDocument()
    expect(screen.getByText('Jordan Lee')).toBeInTheDocument()
    expect(screen.getByText('First visit')).toBeInTheDocument()
    expect(screen.getByText('09:00 – 09:30')).toBeInTheDocument()
  })

  it('shows the empty week message when there are no bookings', async () => {
    signedIn()
    api.providerDetails.mockResolvedValue(details)
    api.providerBookings.mockResolvedValue([])
    renderDashboard()

    expect(await screen.findByText(/No appointments yet/i)).toBeInTheDocument()
  })

  it('shows a generic load error notice', async () => {
    signedIn()
    api.providerDetails.mockRejectedValue(new Error('Backend unavailable'))
    api.providerBookings.mockResolvedValue([])
    renderDashboard()

    expect(await screen.findByRole('alert')).toHaveTextContent('Backend unavailable')
  })

  it('shows the create-service form when the provider profile is missing and publishes it', async () => {
    const user = userEvent.setup()
    signedIn()
    api.providerDetails.mockRejectedValue(new Error('Provider with userId user-1 does not exist'))
    api.providerBookings.mockResolvedValue([])
    renderDashboard()

    expect(await screen.findByRole('heading', { name: 'Publish your service' })).toBeInTheDocument()
    api.createService.mockResolvedValue({ slug: 'clay-clinic' })
    api.providerDetails.mockResolvedValue(details)

    await user.type(screen.getByLabelText('Business name'), 'Clay Clinic')
    await user.type(screen.getByLabelText('Service name'), 'Massage')
    await user.click(screen.getByRole('button', { name: 'Publish service' }))

    await waitFor(() => expect(screen.getByRole('heading', { name: 'Clay Clinic' })).toBeInTheDocument())
    expect(api.createService).toHaveBeenCalledWith({
      userId: 'user-1',
      businessName: 'Clay Clinic',
      serviceName: 'Massage',
      durationInMinutes: 30,
      price: '0',
      rangeStartMinute: 540,
      rangeEndMinute: 1020,
    })
    expect(localStorage.getItem('schedulo.slug.user-1')).toBe('clay-clinic')
  })

  it('shows an error when publishing a service fails', async () => {
    const user = userEvent.setup()
    signedIn()
    api.providerDetails.mockRejectedValue(new Error('Provider does not exist'))
    api.providerBookings.mockResolvedValue([])
    api.createService.mockRejectedValue(new Error('Service already exists'))
    renderDashboard()

    await screen.findByRole('heading', { name: 'Publish your service' })
    await user.type(screen.getByLabelText('Business name'), 'Clay Clinic')
    await user.type(screen.getByLabelText('Service name'), 'Massage')
    await user.click(screen.getByRole('button', { name: 'Publish service' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Service already exists')
  })

  it('submits every settings card with the correct payload', async () => {
    const user = userEvent.setup()
    signedIn()
    mockReady()
    api.updateWorkingTime.mockResolvedValue({ status: true })
    api.updateTimeChunk.mockResolvedValue({ status: true })
    api.updatePrice.mockResolvedValue({ status: true })
    api.updateServiceName.mockResolvedValue({ status: true })
    api.updateBusinessName.mockResolvedValue({ status: true, updatedSlug: 'new-clay-clinic' })
    renderDashboard()
    await screen.findByRole('heading', { name: 'Clay Clinic' })

    await user.click(screen.getByRole('button', { name: 'Save hours' }))
    expect(api.updateWorkingTime).toHaveBeenCalledWith({ userId: 'user-1', rangeStartMinute: 540, rangeEndMinute: 1020 })

    await user.click(screen.getByRole('button', { name: 'Save slot length' }))
    expect(api.updateTimeChunk).toHaveBeenCalledWith({ userId: 'user-1', durationInMinutes: 30 })

    await user.click(screen.getByRole('button', { name: 'Save price' }))
    expect(api.updatePrice).toHaveBeenCalledWith({ userId: 'user-1', price: '0' })

    const forms = screen.getAllByRole('form')
    expect(forms).toHaveLength(5)

    await user.type(screen.getByLabelText('Service name'), 'Deep tissue')
    await user.click(screen.getByRole('button', { name: 'Save service name' }))
    expect(api.updateServiceName).toHaveBeenCalledWith({ userId: 'user-1', serviceName: 'Deep tissue' })

    await user.type(screen.getByLabelText('Business name'), 'New Clay Clinic')
    await user.click(screen.getByRole('button', { name: 'Save business name' }))
    expect(api.updateBusinessName).toHaveBeenCalledWith({ userId: 'user-1', businessName: 'New Clay Clinic' })
    expect(await screen.findByText('Saved. New slug: new-clay-clinic')).toBeInTheDocument()
  })

  it('shows the error when a settings update fails', async () => {
    const user = userEvent.setup()
    signedIn()
    mockReady()
    api.updateWorkingTime.mockRejectedValue(new Error('Invalid hours'))
    renderDashboard()
    await screen.findByRole('heading', { name: 'Clay Clinic' })

    await user.click(screen.getByRole('button', { name: 'Save hours' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid hours')
  })
})
