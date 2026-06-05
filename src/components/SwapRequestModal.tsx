import { useState } from 'react'
import { Avatar } from './Avatar'
import { DAYS, dayLabel } from '../lib/types'
import type { DayKey, Person, PersonId, Schedule } from '../lib/types'

export function SwapRequestModal({
  fromDay,
  schedule,
  peopleById,
  onCancel,
  onConfirm,
}: {
  fromDay: DayKey
  schedule: Schedule
  peopleById: Record<PersonId, Person>
  onCancel: () => void
  onConfirm: (toDay: DayKey) => void
}) {
  const [toDay, setToDay] = useState<DayKey | null>(null)
  // Every other day is a candidate to swap your day with.
  const options = DAYS.filter((d) => d.key !== fromDay)

  return (
    <div className="modal-backdrop" onClick={onCancel}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2>Request a swap</h2>
        <p className="modal-sub">
          You're on duty <strong>{dayLabel(fromDay)}</strong>. Pick the day you'd
          like to swap it with — that person will be asked to approve.
        </p>
        <div className="swap-options">
          {options.map((d) => {
            const carer = peopleById[schedule[d.key]]
            const selected = toDay === d.key
            return (
              <button
                key={d.key}
                className={`swap-option${selected ? ' selected' : ''}`}
                onClick={() => setToDay(d.key)}
              >
                <Avatar person={carer} size={40} />
                <span className="swap-option-text">
                  <strong>{d.label}</strong>
                  <small>{carer.name}</small>
                </span>
                {selected && <span className="check">✓</span>}
              </button>
            )
          })}
        </div>
        <div className="modal-actions">
          <button className="btn ghost" onClick={onCancel}>
            Cancel
          </button>
          <button
            className="btn primary"
            disabled={!toDay}
            onClick={() => toDay && onConfirm(toDay)}
          >
            Send request
          </button>
        </div>
      </div>
    </div>
  )
}
