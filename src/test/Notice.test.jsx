import { render, screen } from '@testing-library/react'
import Notice from '../components/Notice.jsx'

describe('Notice', () => {
  it('renders nothing when there is no content', () => {
    const { container } = render(<Notice />)
    expect(container).toBeEmptyDOMElement()
  })

  it('renders an alert by default for errors', () => {
    render(<Notice>Something went wrong</Notice>)
    expect(screen.getByRole('alert')).toHaveTextContent('Something went wrong')
    expect(screen.getByRole('alert')).toHaveClass('notice--error')
  })

  it('renders a status message for non-error tones', () => {
    render(<Notice tone="ok">Saved.</Notice>)
    expect(screen.getByRole('status')).toHaveTextContent('Saved.')
    expect(screen.getByRole('status')).toHaveClass('notice--ok')
  })
})
