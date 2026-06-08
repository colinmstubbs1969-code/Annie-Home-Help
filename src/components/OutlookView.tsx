import { DayList } from './DayList'
import { addDaysISO, formatShort, rangeWeekStartsISO, weekDatesISO } from '../lib/dates'
import type { DayContext } from '../lib/dayinfo'

export function OutlookView({
  weekStart,
  weeks,
  ctx,
  onRequestSwap,
  onRequestCover,
}: {
  weekStart: string
  weeks: number
  ctx: DayContext
  onRequestSwap: (date: string) => void
  onRequestCover: (date: string) => void
}) {
  const starts = rangeWeekStartsISO(weekStart, weeks)
  const lastDate = addDaysISO(weekStart, weeks * 7 - 1)

  function goTo(value: string) {
    if (!value) return
    const el = document.getElementById(`day-${value}`)
    if (!el) return
    el.scrollIntoView({ behavior: 'smooth', block: 'center' })
    el.classList.add('flash')
    window.setTimeout(() => el.classList.remove('flash'), 1600)
  }

  return (
    <div className="outlook">
      <div className="goto-bar">
        <label htmlFor="goto-date">Go to date</label>
        <input
          id="goto-date"
          type="date"
          min={ctx.todayIso}
          max={lastDate}
          onChange={(e) => goTo(e.target.value)}
        />
      </div>
      <p className="view-intro">
        Looking ahead {weeks} weeks. Tap any of your days to request a swap or cover —
        swaps can be with a day weeks from now.
      </p>
      {starts.map((ws, i) => (
        <div key={ws} className="outlook-week">
          <h2 className="section-title">
            {i === 0 ? 'This week' : `Week of ${formatShort(ws)}`}
          </h2>
          <DayList
            dates={weekDatesISO(ws)}
            ctx={ctx}
            onRequestSwap={onRequestSwap}
            onRequestCover={onRequestCover}
          />
        </div>
      ))}
    </div>
  )
}
