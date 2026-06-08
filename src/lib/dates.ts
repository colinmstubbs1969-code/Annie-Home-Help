import type { DayKey, PersonId, Schedule } from './types'

// All dates are handled as local 'YYYY-MM-DD' strings to avoid timezone drift.

const WEEKDAY_TO_KEY: DayKey[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]
const MONTHS_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
]
const DOW_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function pad(n: number): string {
  return String(n).padStart(2, '0')
}

export function dateToISO(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function isoToDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function todayISO(): string {
  return dateToISO(new Date())
}

export function weekdayKey(iso: string): DayKey {
  return WEEKDAY_TO_KEY[isoToDate(iso).getDay()]
}

export function addDaysISO(iso: string, n: number): string {
  const d = isoToDate(iso)
  d.setDate(d.getDate() + n)
  return dateToISO(d)
}

/** Monday of the week containing `iso`. */
export function startOfWeekMondayISO(iso: string): string {
  const d = isoToDate(iso)
  const mondayOffset = (d.getDay() + 6) % 7 // Mon=0 … Sun=6
  d.setDate(d.getDate() - mondayOffset)
  return dateToISO(d)
}

export function weekDatesISO(weekStartIso: string): string[] {
  return Array.from({ length: 7 }, (_, i) => addDaysISO(weekStartIso, i))
}

export function rangeWeekStartsISO(fromWeekStart: string, count: number): string[] {
  return Array.from({ length: count }, (_, i) => addDaysISO(fromWeekStart, i * 7))
}

/** Six Monday-start weeks covering the given month (with leading/trailing days). */
export function monthGridISO(year: number, monthIndex: number): string[][] {
  const firstOfMonth = dateToISO(new Date(year, monthIndex, 1))
  const gridStart = startOfWeekMondayISO(firstOfMonth)
  return Array.from({ length: 6 }, (_, w) =>
    weekDatesISO(addDaysISO(gridStart, w * 7)),
  )
}

export function monthOf(iso: string): number {
  return isoToDate(iso).getMonth()
}

export function yearOf(iso: string): number {
  return isoToDate(iso).getFullYear()
}

export function dayOfMonth(iso: string): number {
  return isoToDate(iso).getDate()
}

/** e.g. "Fri 5 Jun" */
export function formatShort(iso: string): string {
  const d = isoToDate(iso)
  return `${DOW_SHORT[d.getDay()]} ${d.getDate()} ${MONTHS_SHORT[d.getMonth()]}`
}

/** e.g. "Friday 5 June" */
export function formatLong(iso: string): string {
  const d = isoToDate(iso)
  const dow = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][
    d.getDay()
  ]
  return `${dow} ${d.getDate()} ${MONTHS[d.getMonth()]}`
}

export function monthLabel(year: number, monthIndex: number): string {
  return `${MONTHS[monthIndex]} ${year}`
}

/** Effective carer for a date: a date override wins, else the recurring weekly template. */
export function effectiveCarer(
  iso: string,
  schedule: Schedule,
  overrideMap: Record<string, PersonId>,
): PersonId {
  return overrideMap[iso] ?? schedule[weekdayKey(iso)]
}
