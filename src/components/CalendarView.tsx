import { useState } from 'react'
import { photoFor } from '../lib/defaults'
import {
  dayOfMonth,
  effectiveCarer,
  formatShort,
  isoToDate,
  monthGridISO,
  monthLabel,
} from '../lib/dates'
import type {
  CalendarEvent,
  Person,
  PersonId,
  Schedule,
} from '../lib/types'

const WEEKDAY_HEADERS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export function CalendarView({
  todayIso,
  monthsWindow,
  schedule,
  overrideMap,
  peopleById,
  events,
  onDayTap,
}: {
  todayIso: string
  monthsWindow: number
  schedule: Schedule
  overrideMap: Record<string, PersonId>
  peopleById: Record<PersonId, Person>
  events: CalendarEvent[]
  onDayTap: (date: string) => void
}) {
  const [offset, setOffset] = useState(0)

  const today = isoToDate(todayIso)
  const target = new Date(today.getFullYear(), today.getMonth() + offset, 1)
  const year = target.getFullYear()
  const monthIndex = target.getMonth()
  const weeks = monthGridISO(year, monthIndex)

  const eventDates = new Set(events.map((e) => e.date))

  // Next 3 appointments from today onwards (shared across carers).
  const upcoming = events
    .filter((e) => e.date >= todayIso)
    .sort((a, b) =>
      a.date === b.date
        ? (a.time ?? '99:99').localeCompare(b.time ?? '99:99')
        : a.date.localeCompare(b.date),
    )
    .slice(0, 3)

  return (
    <div className="calendar">
      {upcoming.length > 0 && (
        <section className="upcoming">
          <h2 className="section-title">Next appointments</h2>
          {upcoming.map((e) => (
            <button key={e.id} className="upcoming-item" onClick={() => onDayTap(e.date)}>
              <span className="upcoming-when">
                {formatShort(e.date)}
                {e.time && ` · ${e.time}`}
              </span>
              <span className="upcoming-title">{e.title}</span>
              <span className="upcoming-by">added by {peopleById[e.created_by]?.name}</span>
            </button>
          ))}
        </section>
      )}

      <div className="cal-nav">
        <button
          className="cal-arrow"
          disabled={offset === 0}
          onClick={() => setOffset((o) => Math.max(0, o - 1))}
          aria-label="Previous month"
        >
          ‹
        </button>
        <div className="cal-month">{monthLabel(year, monthIndex)}</div>
        <button
          className="cal-arrow"
          disabled={offset >= monthsWindow - 1}
          onClick={() => setOffset((o) => Math.min(monthsWindow - 1, o + 1))}
          aria-label="Next month"
        >
          ›
        </button>
      </div>

      <div className="cal-grid cal-head">
        {WEEKDAY_HEADERS.map((h) => (
          <div key={h} className="cal-dow">
            {h}
          </div>
        ))}
      </div>

      {weeks.map((week, wi) => (
        <div key={wi} className="cal-grid">
          {week.map((iso) => {
            const inMonth = isoToDate(iso).getMonth() === monthIndex
            const carerId = effectiveCarer(iso, schedule, overrideMap)
            const carer = peopleById[carerId]
            const isToday = iso === todayIso
            const isPast = iso < todayIso
            return (
              <button
                key={iso}
                className={`cal-cell${inMonth ? '' : ' out'}${isToday ? ' today' : ''}${
                  isPast ? ' past' : ''
                }`}
                onClick={() => inMonth && onDayTap(iso)}
                disabled={!inMonth}
              >
                <span className="cal-date">{dayOfMonth(iso)}</span>
                {inMonth && carer && (
                  <img className="cal-avatar" src={photoFor(carer)} alt={carer.name} />
                )}
                {inMonth && eventDates.has(iso) && <span className="cal-dot" />}
              </button>
            )
          })}
        </div>
      ))}

      <p className="cal-legend">
        Small photo = who's on duty · dot = appointment. Tap a day to see details or add an
        appointment.
      </p>
    </div>
  )
}
