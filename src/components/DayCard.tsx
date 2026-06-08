import { Avatar } from './Avatar'
import { dayLabel, type Person } from '../lib/types'
import { formatShort, weekdayKey } from '../lib/dates'

export function DayCard({
  dateIso,
  carer,
  isToday,
  isMine,
  isPast,
  openCover,
  outgoingSwap,
  outgoingCover,
  onRequestSwap,
  onRequestCover,
}: {
  dateIso: string
  carer: Person
  isToday: boolean
  isMine: boolean
  isPast: boolean
  openCover: boolean
  outgoingSwap: boolean
  outgoingCover: boolean
  onRequestSwap: (date: string) => void
  onRequestCover: (date: string) => void
}) {
  const weekday = dayLabel(weekdayKey(dateIso))
  const short = formatShort(dateIso) // "Fri 5 Jun"
  const dateBit = short.split(' ').slice(1).join(' ') // "5 Jun"

  return (
    <div
      id={`day-${dateIso}`}
      className={`day-card${isToday ? ' today' : ''}${isPast ? ' past' : ''}`}
    >
      <div className="day-name">
        <span className="day-weekday">{weekday}</span>
        <span className="day-date">
          {dateBit}
          {isToday && <span className="today-pill">Today</span>}
        </span>
      </div>
      <Avatar person={carer} size={52} />
      <div className="carer-info">
        <div className="carer-name">
          {carer.name}
          {isMine && <span className="you-pill">You</span>}
        </div>

        {isMine && !isPast ? (
          outgoingSwap ? (
            <div className="carer-sub">Swap requested…</div>
          ) : outgoingCover ? (
            <div className="carer-sub">Cover requested…</div>
          ) : (
            <div className="day-actions">
              <button className="link-btn" onClick={() => onRequestSwap(dateIso)}>
                Request swap
              </button>
              <span className="dot-sep">·</span>
              <button className="link-btn" onClick={() => onRequestCover(dateIso)}>
                Request cover
              </button>
            </div>
          )
        ) : openCover ? (
          <div className="cover-needed">Cover needed</div>
        ) : (
          <div className="carer-sub">on duty</div>
        )}
      </div>
    </div>
  )
}
