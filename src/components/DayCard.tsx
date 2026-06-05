import { Avatar } from './Avatar'
import type { DayKey, Person } from '../lib/types'

export function DayCard({
  dayLabel,
  dayKey,
  carer,
  isToday,
  isMine,
  hasOutgoing,
  onRequestSwap,
}: {
  dayLabel: string
  dayKey: DayKey
  carer: Person
  isToday: boolean
  isMine: boolean
  hasOutgoing: boolean
  onRequestSwap: (day: DayKey) => void
}) {
  return (
    <div className={`day-card${isToday ? ' today' : ''}`}>
      <div className="day-name">
        {dayLabel}
        {isToday && <span className="today-pill">Today</span>}
      </div>
      <Avatar person={carer} size={56} />
      <div className="carer-info">
        <div className="carer-name">
          {carer.name}
          {isMine && <span className="you-pill">You</span>}
        </div>
        {isMine ? (
          <button
            className="link-btn"
            onClick={() => onRequestSwap(dayKey)}
            disabled={hasOutgoing}
          >
            {hasOutgoing ? 'Swap requested…' : 'Request swap'}
          </button>
        ) : (
          <div className="carer-sub">on duty</div>
        )}
      </div>
    </div>
  )
}
