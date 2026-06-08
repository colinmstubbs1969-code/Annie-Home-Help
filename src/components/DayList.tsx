import { DayCard } from './DayCard'
import { dayInfo, type DayContext } from '../lib/dayinfo'

export function DayList({
  dates,
  ctx,
  onRequestSwap,
  onRequestCover,
}: {
  dates: string[]
  ctx: DayContext
  onRequestSwap: (date: string) => void
  onRequestCover: (date: string) => void
}) {
  return (
    <div className="week">
      {dates.map((d) => {
        const info = dayInfo(d, ctx)
        return (
          <DayCard
            key={d}
            dateIso={d}
            carer={info.carer}
            isToday={info.isToday}
            isMine={info.isMine}
            isPast={info.isPast}
            openCover={info.openCover}
            outgoingSwap={info.outgoingSwap}
            outgoingCover={info.outgoingCover}
            onRequestSwap={onRequestSwap}
            onRequestCover={onRequestCover}
          />
        )
      })}
    </div>
  )
}
