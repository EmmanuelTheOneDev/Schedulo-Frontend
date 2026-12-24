import { useEffect, useRef, useState } from 'react'
import { api } from '../api.js'
import { clock, dayLabel, timeRange } from '../lib/time.js'
import Notice from './Notice.jsx'

const GREETING =
  'Hi! I’m Schedulo’s booking assistant. Tell me your name, what your visit is about and a day that suits you. I’ll check real open times and put together a short brief for the provider.'

let messageSequence = 0
function nextMessageId() {
  messageSequence += 1
  return `ai-message-${messageSequence}`
}

function briefChips(brief) {
  if (!brief) return []
  const chips = []
  if (brief.customerName) chips.push(`Name: ${brief.customerName}`)
  if (brief.visitReason) chips.push(`Visit: ${brief.visitReason}`)
  if (brief.preferredDay) chips.push(`Day: ${dayLabel(brief.preferredDay)}`)
  if (brief.preferredStartMinute != null) chips.push(`Time: ${clock(brief.preferredStartMinute)}`)
  return chips
}

/**
 * Claymorphism intake chat. Each dropped message pops in with a springy clay
 * animation; the assistant only proposes real slots from the backend and never
 * creates a booking itself.
 */
export default function AiIntake({ slug, onSelectSlot, onClose }) {
  const [sessionId, setSessionId] = useState(null)
  const [messages, setMessages] = useState(() => [
    { id: nextMessageId(), role: 'assistant', text: GREETING, popDelay: 0 },
  ])
  const [input, setInput] = useState('')
  const [brief, setBrief] = useState(null)
  const [questionCount, setQuestionCount] = useState(0)
  const [maxQuestions, setMaxQuestions] = useState(10)
  const [complete, setComplete] = useState(false)
  const [proposedSlot, setProposedSlot] = useState(null)
  const [availableSlots, setAvailableSlots] = useState([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const threadEndRef = useRef(null)

  useEffect(() => {
    threadEndRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' })
  }, [messages, busy])

  async function send(rawText) {
    const text = rawText.trim()
    if (!text || busy || complete || text.length > 1000) return

    const userMessage = { id: nextMessageId(), role: 'user', text, popDelay: 0 }
    setMessages((previous) => [...previous, userMessage])
    setInput('')
    setBusy(true)
    setError(null)

    try {
      const data = await api.intake({
        slug,
        sessionId: sessionId ?? undefined,
        message: text,
      })
      setSessionId(data.sessionId ?? sessionId)
      setBrief(data.brief ?? null)
      setQuestionCount(data.questionCount ?? 0)
      setMaxQuestions(data.maxQuestions ?? 10)
      setComplete(Boolean(data.complete))
      setProposedSlot(data.proposedSlot ?? null)
      setAvailableSlots(data.availableSlots ?? [])
      setMessages((previous) => [
        ...previous,
        {
          id: nextMessageId(),
          role: 'assistant',
          text: data.reply || 'Could you say a little more?',
          popDelay: 90,
        },
      ])
    } catch (err) {
      // Roll back the failed turn so the customer can retry without losing context.
      setMessages((previous) => previous.filter((message) => message.id !== userMessage.id))
      setInput(text)
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  function restart() {
    setSessionId(null)
    setMessages([{ id: nextMessageId(), role: 'assistant', text: GREETING, popDelay: 0 }])
    setInput('')
    setBrief(null)
    setQuestionCount(0)
    setComplete(false)
    setProposedSlot(null)
    setAvailableSlots([])
    setError(null)
  }

  function submit(event) {
    event.preventDefault()
    send(input)
  }

  const chips = briefChips(brief)
  const progress = Math.min(100, Math.round((questionCount / Math.max(1, maxQuestions)) * 100))
  const mood = busy
    ? 'ai-buddy--thinking'
    : proposedSlot
      ? 'ai-buddy--happy'
      : 'ai-buddy--curious'

  return (
    <section className={`ai-panel card ${busy ? 'ai-panel--busy' : ''}`} aria-label="AI booking assistant">
      <header className="ai-head">
        <div className={`ai-buddy ${mood}`} aria-hidden="true">
          <span className="ai-buddy__eye ai-buddy__eye--left" />
          <span className="ai-buddy__eye ai-buddy__eye--right" />
          <span className="ai-buddy__smile" />
        </div>
        <div className="ai-head__copy">
          <h2 className="card__title">Ask Schedulo AI</h2>
          <p className="helper">A quick chat, real availability only, no booking until you confirm.</p>
        </div>
        {onClose && (
          <button type="button" className="button button--small" onClick={onClose}>
            Pick a time manually
          </button>
        )}
      </header>

      <div className="ai-progress">
        <span className="ai-progress__label">
          Question {questionCount} of {maxQuestions}
        </span>
        <div className="ai-progress__track" aria-hidden="true">
          <div className="ai-progress__fill" style={{ width: `${progress}%` }} />
        </div>
      </div>

      <div className="ai-thread" role="log" aria-live="polite" aria-label="Conversation">
        {messages.map((message) => (
          <div
            key={message.id}
            className={`ai-msg ai-msg--${message.role} ai-msg--pop`}
            style={{ '--pop-delay': `${message.popDelay}ms` }}
            data-pop-delay={message.popDelay}
          >
            {message.role === 'assistant' && (
              <span className="ai-msg__orb" aria-hidden="true">
                S
              </span>
            )}
            <div className="ai-msg__body">
              <span className="ai-msg__meta">{message.role === 'assistant' ? 'Schedulo' : 'You'}</span>
              <p className="ai-msg__text">{message.text}</p>
            </div>
          </div>
        ))}
        {busy && (
          <div className="ai-msg ai-msg--assistant ai-typing" aria-label="Schedulo is thinking">
            <span className="ai-msg__orb" aria-hidden="true">
              S
            </span>
            <span className="ai-typing__dots" aria-hidden="true">
              <i className="ai-typing__dot" />
              <i className="ai-typing__dot" />
              <i className="ai-typing__dot" />
            </span>
          </div>
        )}
        <div ref={threadEndRef} />
      </div>

      {chips.length > 0 && (
        <div className="ai-brief">
          <span className="ai-brief__label">Brief for the provider</span>
          <div className="ai-brief__chips">
            {chips.map((chip, index) => (
              <span
                key={chip}
                className="ai-brief__chip ai-pop"
                style={{ '--pop-delay': `${index * 70}ms` }}
              >
                {chip}
              </span>
            ))}
          </div>
        </div>
      )}

      {proposedSlot && (
        <div className="ai-proposal ai-pop">
          <span className="ai-proposal__badge" aria-hidden="true">
            ✓
          </span>
          <div className="ai-proposal__copy">
            <span className="ai-proposal__label">Real time found</span>
            <strong>
              {dayLabel(proposedSlot.day)} · {timeRange(proposedSlot.startMinute, proposedSlot.endMinute)}
            </strong>
          </div>
          <button
            type="button"
            className="button"
            onClick={() => onSelectSlot?.(proposedSlot, brief)}
          >
            Use this time
          </button>
        </div>
      )}

      {!proposedSlot && availableSlots.length > 0 && (
        <div className="ai-slots">
          <span className="ai-slots__label">Open times on {dayLabel(availableSlots[0].day)}</span>
          <div className="ai-slots__row">
            {availableSlots.slice(0, 12).map((slot, index) => (
              <button
                key={`${slot.day}-${slot.startMinute}`}
                type="button"
                className="ai-slot ai-pop"
                style={{ '--pop-delay': `${index * 45}ms` }}
                disabled={busy || complete}
                onClick={() =>
                  send(`Can we do ${dayLabel(slot.day)} at ${clock(slot.startMinute)}?`)
                }
              >
                {clock(slot.startMinute)} – {clock(slot.endMinute)}
              </button>
            ))}
          </div>
        </div>
      )}

      <Notice>{error}</Notice>

      {complete ? (
        <div className="ai-compose ai-compose--done">
          <p className="helper">
            {proposedSlot
              ? 'Use the time above to review and confirm your booking.'
              : 'This chat has reached its question limit.'}
          </p>
          <button type="button" className="button button--small" onClick={restart}>
            Start a new chat
          </button>
        </div>
      ) : (
        <form className="ai-compose" onSubmit={submit}>
          <input
            aria-label="Message Schedulo AI"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="e.g. Jordan, first visit, Monday morning…"
            maxLength={1000}
            disabled={busy}
            required
          />
          <button className="button" type="submit" disabled={busy || !input.trim()}>
            {busy ? 'Thinking…' : 'Send'}
          </button>
        </form>
      )}
    </section>
  )
}
