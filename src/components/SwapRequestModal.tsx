import { useState } from 'react'
import { Avatar } from './Avatar'
import {
  effectiveCarer,
  formatLong,
  formatShort,
  rangeWeekStartsISO,
  weekDatesISO,
} from '../lib/dates'
import type { Person, PersonId, Schedule } from '../lib/types'

export function SwapRequestModal({
  fromDate,
  me,
  todayIso,
  weekStart,
  weeks,
  schedule,
  overrideMap,
  peopleById,
  onCancel,
  onConfirm,
}: {
  fromDate: string
  me: PersonId
  todayIso: string
  weekStart: string
  weeks: number
  schedule: Schedule
  overrideMap: Record<string, PersonId>
  peopleById: Record<PersonId, Person>
  onCancel: () => void
  onConfirm: (toDate: string) => void
}) {
  const [toDate, setToDate] = useState<string | null>(null)

  // Candidate target dates: any upcoming day in the window covered by someone else.
  const groups = rangeWeekStartsISO(weekStart, weeks)
    .map((ws, i) => {
      const dates = weekDatesISO(ws).filter((d) => {
        if (d < todayIso || d === fromDate) return false
        return effectiveCarer(d, schedule, overrideMap) !== me
      })
      return { ws, i, dates }
    })
    .filter((g) => g.dates.length > 0)

  return (
    <div className="modal-backdrop" onClick={onCancel}>
      <div className="modal tall" onClick={(e) => e.stopPropagation()}>
        <div className="modal-sticky-head">
          <div className="sticky-row">
            <button className="btn ghost small" onClick={onCancel}>
              Cancel
            </button>
            <h2>Request a swap</h2>
            <button
              className="btn primary small"
              disabled={!toDate}
              onClick={() => toDate && onConfirm(toDate)}
            >
              Send
            </button>
          </div>
        </div>
        <p className="modal-sub">
          You're on duty <strong>{formatLong(fromDate)}</strong>. Pick the day you'd like in
          return — it can be weeks away. That carer will be asked to approve, and only those two
          dates change.
        </p>
        <div className="swap-options">
          {groups.map((g) => (
            <div key={g.ws} className="swap-group">
              <div className="swap-group-head">
                {g.i === 0 ? 'This week' : `Week of ${formatShort(g.ws)}`}
              </div>
              {g.dates.map((d) => {
                const carer = peopleById[effectiveCarer(d, schedule, overrideMap)]
                const selected = toDate === d
                return (
                  <button
                    key={d}
                    className={`swap-option${selected ? ' selected' : ''}`}
                    onClick={() => setToDate(d)}
                  >
                    <Avatar person={carer} size={40} />
                    <span className="swap-option-text">
                      <strong>{formatShort(d)}</strong>
                      <small>{carer.name}</small>
                    </span>
                    {selected && <span className="check">✓</span>}
                  </button>
                )
              })}
            </div>
          ))}
          {groups.length === 0 && (
            <p className="hint">No other carers' days available to swap with.</p>
          )}
        </div>
      </div>
    </div>
  )
}
