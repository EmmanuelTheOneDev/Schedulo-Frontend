import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import HomePage from '../pages/HomePage.jsx'
import AboutPage from '../pages/AboutPage.jsx'

function renderHome() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/book/:slug" element={<div>Booking page</div>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('HomePage', () => {
  it('shows only the provider slug form', () => {
    renderHome()

    expect(screen.getByRole('heading', { name: 'Find your provider.' })).toBeInTheDocument()
    expect(screen.getByLabelText('Provider slug')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Find times' })).toBeInTheDocument()
    expect(screen.queryByText(/register/i)).not.toBeInTheDocument()
  })

  it('navigates to the trimmed provider slug', async () => {
    const user = userEvent.setup()
    renderHome()

    await user.type(screen.getByLabelText('Provider slug'), '  clay-clinic  ')
    await user.click(screen.getByRole('button', { name: 'Find times' }))

    expect(screen.getByText('Booking page')).toBeInTheDocument()
  })

  it('does not navigate when the slug is blank', async () => {
    const user = userEvent.setup()
    renderHome()

    await user.click(screen.getByRole('button', { name: 'Find times' }))

    expect(screen.getByRole('heading', { name: 'Find your provider.' })).toBeInTheDocument()
  })
})

describe('AboutPage', () => {
  it('explains how Schedulo works', () => {
    render(<AboutPage />)
    expect(screen.getByRole('heading', { name: 'About Schedulo' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'How it works' })).toBeInTheDocument()
    expect(screen.getAllByRole('listitem')).toHaveLength(3)
  })
})
