import { Avatar } from './Avatar'
import { formatLong } from '../lib/dates'
import type { CoverRequest, Person, PersonId, SwapRequest } from '../lib/types'

export function RequestsInbox({
  incomingSwaps,
  openCovers,
  myPendingSwaps,
  myOpenCovers,
  peopleById,
  onAccept,
  onDecline,
  onCover,
  onCancelCover,
}: {
  incomingSwaps: SwapRequest[]
  openCovers: CoverRequest[]
  myPendingSwaps: SwapRequest[]
  myOpenCovers: CoverRequest[]
  peopleById: Record<PersonId, Person>
  onAccept: (id: string) => void
  onDecline: (id: string) => void
  onCover: (id: string) => void
  onCancelCover: (id: string) => void
}) {
  const anything =
    incomingSwaps.length || openCovers.length || myPendingSwaps.length || myOpenCovers.length
  if (!anything) return null

  const person = (id: PersonId): Person => peopleById[id]

  return (
    <section className="inbox">
      {incomingSwaps.length > 0 && (
        <>
          <h2 className="section-title">Swap requests for you</h2>
          {incomingSwaps.map((r) => (
            <div key={r.id} className="request-card">
              <Avatar person={person(r.from_person_id)} size={44} />
              <div className="request-text">
                <strong>{person(r.from_person_id).name}</strong> wants to take your{' '}
                <strong>{formatLong(r.to_date)}</strong> and give you their{' '}
                <strong>{formatLong(r.from_date)}</strong>.
              </div>
              <div className="request-actions">
                <button className="btn small ghost" onClick={() => onDecline(r.id)}>
                  Decline
                </button>
                <button className="btn small primary" onClick={() => onAccept(r.id)}>
                  Accept
                </button>
              </div>
            </div>
          ))}
        </>
      )}

      {openCovers.length > 0 && (
        <>
          <h2 className="section-title">Cover needed</h2>
          {openCovers.map((c) => (
            <div key={c.id} className="request-card cover">
              <Avatar person={person(c.requester_id)} size={44} />
              <div className="request-text">
                <strong>{person(c.requester_id).name}</strong> needs someone to cover{' '}
                <strong>{formatLong(c.date)}</strong>.
              </div>
              <div className="request-actions">
                <button className="btn small primary" onClick={() => onCover(c.id)}>
                  I can cover
                </button>
              </div>
            </div>
          ))}
        </>
      )}

      {(myPendingSwaps.length > 0 || myOpenCovers.length > 0) && (
        <>
          <h2 className="section-title">Your pending requests</h2>
          {myPendingSwaps.map((r) => (
            <div key={r.id} className="request-card muted">
              <Avatar person={person(r.to_person_id)} size={44} />
              <div className="request-text">
                Waiting for <strong>{person(r.to_person_id).name}</strong> to approve swapping
                your <strong>{formatLong(r.from_date)}</strong> for their{' '}
                <strong>{formatLong(r.to_date)}</strong>.
              </div>
            </div>
          ))}
          {myOpenCovers.map((c) => (
            <div key={c.id} className="request-card muted">
              <div className="request-text">
                Waiting for someone to cover your <strong>{formatLong(c.date)}</strong>.
              </div>
              <div className="request-actions">
                <button className="btn small ghost" onClick={() => onCancelCover(c.id)}>
                  Cancel
                </button>
              </div>
            </div>
          ))}
        </>
      )}
    </section>
  )
}
