import { Avatar } from './Avatar'
import { AppointmentForm } from './AppointmentForm'
import { formatLong } from '../lib/dates'
import type { CalendarEvent, CoverRequest, Person, PersonId } from '../lib/types'
import type { DayInfo } from '../lib/dayinfo'

export function DayDetailSheet({
  dateIso,
  info,
  coverReq,
  events,
  peopleById,
  me,
  onRequestSwap,
  onRequestCover,
  onAcceptCover,
  onAddEvent,
  onDeleteEvent,
  onClose,
}: {
  dateIso: string
  info: DayInfo
  coverReq: CoverRequest | null
  events: CalendarEvent[]
  peopleById: Record<PersonId, Person>
  me: PersonId
  onRequestSwap: (date: string) => void
  onRequestCover: (date: string) => void
  onAcceptCover: (coverId: string) => void
  onAddEvent: (v: { title: string; time: string | null; notes: string | null }) => void
  onDeleteEvent: (eventId: string) => void
  onClose: () => void
}) {
  const dayEvents = events
    .filter((e) => e.date === dateIso)
    .sort((a, b) => (a.time ?? '99').localeCompare(b.time ?? '99'))

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal tall" onClick={(e) => e.stopPropagation()}>
        <h2>{formatLong(dateIso)}</h2>

        <div className="duty-row">
          <Avatar person={info.carer} size={48} />
          <div>
            <div className="duty-label">On duty</div>
            <div className="duty-name">
              {info.carer.name}
              {info.isMine && <span className="you-pill">You</span>}
            </div>
          </div>
        </div>

        {/* Duty actions */}
        {info.isMine && !info.isPast && !info.outgoingSwap && !info.outgoingCover && (
          <div className="modal-actions tight">
            <button className="btn ghost" onClick={() => onRequestSwap(dateIso)}>
              Request swap
            </button>
            <button className="btn ghost" onClick={() => onRequestCover(dateIso)}>
              Request cover
            </button>
          </div>
        )}
        {info.isMine && info.outgoingSwap && (
          <p className="hint">You've requested a swap for this day.</p>
        )}
        {info.isMine && info.outgoingCover && (
          <p className="hint">You've asked the others to cover this day.</p>
        )}
        {info.openCover && coverReq && (
          <div className="cover-banner">
            <span>
              <strong>{peopleById[coverReq.requester_id].name}</strong> needs cover this day.
            </span>
            <button className="btn small primary" onClick={() => onAcceptCover(coverReq.id)}>
              I can cover
            </button>
          </div>
        )}

        {/* Appointments */}
        <h3 className="section-title">Appointments &amp; duties</h3>
        {dayEvents.length === 0 && <p className="hint">Nothing added for this day yet.</p>}
        <div className="appt-list">
          {dayEvents.map((e) => (
            <div key={e.id} className="appt-item">
              <div className="appt-main">
                {e.time && <span className="appt-time">{e.time}</span>}
                <span className="appt-title">{e.title}</span>
                {e.notes && <span className="appt-notes">{e.notes}</span>}
                <span className="appt-by">added by {peopleById[e.created_by].name}</span>
              </div>
              {e.created_by === me && (
                <button
                  className="appt-delete"
                  aria-label="Delete"
                  onClick={() => onDeleteEvent(e.id)}
                >
                  ✕
                </button>
              )}
            </div>
          ))}
        </div>

        <AppointmentForm onAdd={onAddEvent} />

        <div className="modal-actions">
          <button className="btn primary block" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  )
}
