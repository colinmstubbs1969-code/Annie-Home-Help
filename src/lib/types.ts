export type DayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun'

export const DAYS: { key: DayKey; label: string }[] = [
  { key: 'mon', label: 'Monday' },
  { key: 'tue', label: 'Tuesday' },
  { key: 'wed', label: 'Wednesday' },
  { key: 'thu', label: 'Thursday' },
  { key: 'fri', label: 'Friday' },
  { key: 'sat', label: 'Saturday' },
  { key: 'sun', label: 'Sunday' },
]

export type PersonId = 'colin' | 'nicola' | 'dan' | 'jane'

export interface Person {
  id: PersonId
  name: string
  /** Optional override photo (uploaded). When null, the bundled default is used. */
  photo_url: string | null
  sort_order: number
}

/** The recurring weekly template: each weekday's default carer. */
export type Schedule = Record<DayKey, PersonId>

/** A one-off change to a single date's carer (from a swap or cover). Never edits the template. */
export interface DateOverride {
  date: string // 'YYYY-MM-DD'
  person_id: PersonId
  reason: 'swap' | 'cover'
}

export type SwapStatus = 'pending' | 'accepted' | 'declined'

/** A request to swap two specific dates between two carers. */
export interface SwapRequest {
  id: string
  from_person_id: PersonId
  from_date: string // requester's date
  to_person_id: PersonId
  to_date: string // the date the requester wants (target's date)
  status: SwapStatus
  created_at: string
}

export type CoverStatus = 'open' | 'covered' | 'cancelled'

/** A request asking anyone to cover a single evening (no exchange). First to accept wins. */
export interface CoverRequest {
  id: string
  date: string
  requester_id: PersonId
  status: CoverStatus
  covered_by: PersonId | null
  created_at: string
}

/** An appointment / special duty attached to a day, addable by any carer. */
export interface CalendarEvent {
  id: string
  date: string
  title: string
  time: string | null // free-text or 'HH:MM'
  notes: string | null
  created_by: PersonId
  created_at: string
}

export function dayLabel(day: DayKey): string {
  return DAYS.find((d) => d.key === day)?.label ?? day
}

/* ---------- Shopping list ---------- */

export interface Produce {
  id: string
  name: string
  default_qty: number
  sort_order: number
}

export interface ShoppingItem {
  id: string
  week_start: string // Monday of the shopping week
  name: string
  quantity: number
  added_by: PersonId
}

export type ShoppingStatus = 'building' | 'confirmed'

export interface ShoppingWeek {
  week_start: string
  status: ShoppingStatus
  confirmed_by: PersonId | null
  confirmed_at: string | null
}
