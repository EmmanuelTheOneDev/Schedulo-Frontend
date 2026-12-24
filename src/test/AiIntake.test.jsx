import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import AiIntake from '../components/AiIntake.jsx'
import { api } from '../api.js'

vi.mock('../api.js', () => ({
  api: { intake: vi.fn() },
}))

const proposed = { day: 'MONDAY', startMinute: 540, endMinute: 570 }

const firstReply = {
  sessionId: 'session-1',
  reply: 'Nice to meet you, Jordan. What is your visit about?',
  questionCount: 1,
  maxQuestions: 10,
  complete: false,
  readyToBook: false,
  brief: { customerName: 'Jordan Lee' },
  proposedSlot: null,
  availableSlots: [],
}

describe('AiIntake', () => {
  it('shows the clay greeting and question meter before any API call', () => {
    render(<AiIntake slug="clay-clinic" />)

    expect(screen.getByRole('log')).toHaveTextContent('I’m Schedulo’s booking assistant')
    expect(screen.getByText('Question 0 of 10')).toBeInTheDocument()
    expect(document.querySelectorAll('.ai-msg--pop')).toHaveLength(1)
    expect(api.intake).not.toHaveBeenCalled()
  })

  it('drops and pops each message, then accumulates the provider brief', async () => {
    const user = userEvent.setup()
    api.intake.mockResolvedValueOnce(firstReply)
    render(<AiIntake slug="clay-clinic" />)

    await user.type(screen.getByLabelText('Message Schedulo AI'), 'My name is Jordan Lee')
    await user.click(screen.getByRole('button', { name: 'Send' }))

    expect(await screen.findByText('Nice to meet you, Jordan. What is your visit about?')).toBeInTheDocument()
    expect(api.intake).toHaveBeenCalledWith({
      slug: 'clay-clinic',
      sessionId: undefined,
      message: 'My name is Jordan Lee',
    })
    expect(screen.getByText('Question 1 of 10')).toBeInTheDocument()
    expect(screen.getByText('Name: Jordan Lee')).toBeInTheDocument()

    const messages = document.querySelectorAll('.ai-msg--pop')
    expect(messages).toHaveLength(3)
    expect(messages[1].getAttribute('data-pop-delay')).toBe('0')
    expect(messages[2].getAttribute('data-pop-delay')).toBe('90')
  })

  it('continues the same session and hands a proposed real slot to the booking form', async () => {
    const user = userEvent.setup()
    const onSelectSlot = vi.fn()
    api.intake.mockResolvedValueOnce(firstReply).mockResolvedValueOnce({
      sessionId: 'session-1',
      reply: 'Monday at 09:00 is open. Please confirm.',
      questionCount: 3,
      maxQuestions: 10,
      complete: true,
      readyToBook: true,
      brief: {
        customerName: 'Jordan Lee',
        visitReason: 'Lower back pain',
        preferredDay: 'MONDAY',
        preferredStartMinute: 540,
        preferredEndMinute: 570,
      },
      proposedSlot: proposed,
      availableSlots: [proposed],
    })
    render(<AiIntake slug="clay-clinic" onSelectSlot={onSelectSlot} />)

    await user.type(screen.getByLabelText('Message Schedulo AI'), 'Jordan Lee')
    await user.click(screen.getByRole('button', { name: 'Send' }))
    await screen.findByText('Nice to meet you, Jordan. What is your visit about?')

    await user.type(screen.getByLabelText('Message Schedulo AI'), 'Monday at 9am for lower back pain')
    await user.click(screen.getByRole('button', { name: 'Send' }))
    expect(await screen.findByText('Real time found')).toBeInTheDocument()
    expect(screen.getByText('Monday · 09:00 – 09:30')).toBeInTheDocument()
    expect(screen.getByText('Visit: Lower back pain')).toBeInTheDocument()
    expect(api.intake).toHaveBeenLastCalledWith({
      slug: 'clay-clinic',
      sessionId: 'session-1',
      message: 'Monday at 9am for lower back pain',
    })

    await user.click(screen.getByRole('button', { name: 'Use this time' }))
    expect(onSelectSlot).toHaveBeenCalledWith(proposed, {
      customerName: 'Jordan Lee',
      visitReason: 'Lower back pain',
      preferredDay: 'MONDAY',
      preferredStartMinute: 540,
      preferredEndMinute: 570,
    })
    expect(screen.getByRole('button', { name: 'Start a new chat' })).toBeInTheDocument()
  })

  it('offers real alternative slots when the requested minute is unavailable', async () => {
    const user = userEvent.setup()
    const alternative = { day: 'MONDAY', startMinute: 570, endMinute: 600 }
    api.intake.mockResolvedValueOnce({
      sessionId: 'session-2',
      reply: 'That minute is taken. Monday at 09:30 is open.',
      questionCount: 4,
      maxQuestions: 10,
      complete: false,
      readyToBook: false,
      brief: { customerName: 'Jordan Lee', preferredDay: 'MONDAY' },
      proposedSlot: null,
      availableSlots: [alternative],
    })
    render(<AiIntake slug="clay-clinic" />)

    await user.type(screen.getByLabelText('Message Schedulo AI'), 'Monday at 9am')
    await user.click(screen.getByRole('button', { name: 'Send' }))
    expect(await screen.findByText('Open times on Monday')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: '09:30 – 10:00' }))
    expect(api.intake).toHaveBeenLastCalledWith({
      slug: 'clay-clinic',
      sessionId: 'session-2',
      message: 'Can we do Monday at 09:30?',
    })
  })

  it('rolls back the failed message and lets the customer retry', async () => {
    const user = userEvent.setup()
    api.intake.mockRejectedValueOnce(new Error('AI provider request failed'))
    render(<AiIntake slug="clay-clinic" />)

    await user.type(screen.getByLabelText('Message Schedulo AI'), 'Hello')
    await user.click(screen.getByRole('button', { name: 'Send' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('AI provider request failed')
    expect(document.querySelectorAll('.ai-msg--pop')).toHaveLength(1)
    expect(screen.getByLabelText('Message Schedulo AI')).toHaveValue('Hello')
  })

  it('restarts cleanly after reaching the question limit', async () => {
    const user = userEvent.setup()
    api.intake.mockResolvedValueOnce({
      sessionId: 'session-3',
      reply: 'We have reached the maximum of 10 questions.',
      questionCount: 10,
      maxQuestions: 10,
      complete: true,
      readyToBook: false,
      brief: null,
      proposedSlot: null,
      availableSlots: [],
    })
    render(<AiIntake slug="clay-clinic" />)

    await user.type(screen.getByLabelText('Message Schedulo AI'), 'Hello')
    await user.click(screen.getByRole('button', { name: 'Send' }))
    expect(await screen.findByRole('button', { name: 'Start a new chat' })).toBeInTheDocument()
    expect(screen.queryByLabelText('Message Schedulo AI')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Start a new chat' }))
    expect(screen.getByLabelText('Message Schedulo AI')).toBeInTheDocument()
    expect(screen.getByText('Question 0 of 10')).toBeInTheDocument()
    expect(document.querySelectorAll('.ai-msg--pop')).toHaveLength(1)
  })
})
