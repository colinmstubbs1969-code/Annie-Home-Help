import { Avatar } from './Avatar'
import { dayLabel } from '../lib/types'
import type { Person, PersonId, SwapRequest } from '../lib/types'

export function SwapRequestsInbox({
  incoming,
  outgoing,
  peopleById,
  onAccept,
  onDecline,
}: {
  incoming: SwapRequest[]
  outgoing: SwapRequest[]
  peopleById: Record<PersonId, Person>
  onAccept: (id: string) => void
  onDecline: (id: string) => void
}) {
  if (incoming.length === 0 && outgoing.length === 0) return null

  return (
    <section className="inbox">
      {incoming.length > 0 && (
        <>
          <h2 className="section-title">Swap requests for you</h2>
          {incoming.map((r) => {
            const from = peopleById[r.from_person_id]
            return (
              <div key={r.id} className="request-card">
                <Avatar person={from} size={48} />
                <div className="request-text">
                  <strong>{from.name}</strong> wants to take your{' '}
                  <strong>{dayLabel(r.to_day)}</strong> and give you their{' '}
                  <strong>{dayLabel(r.from_day)}</strong>.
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
            )
          })}
        </>
      )}

      {outgoing.length > 0 && (
        <>
          <h2 className="section-title">Your pending requests</h2>
          {outgoing.map((r) => {
            const to = peopleById[r.to_person_id]
            return (
              <div key={r.id} className="request-card muted">
                <Avatar person={to} size={48} />
                <div className="request-text">
                  Waiting for <strong>{to.name}</strong> to approve swapping your{' '}
                  <strong>{dayLabel(r.from_day)}</strong> for their{' '}
                  <strong>{dayLabel(r.to_day)}</strong>.
                </div>
              </div>
            )
          })}
        </>
      )}
    </section>
  )
}
