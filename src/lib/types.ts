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

/** Schedule maps each day to the carer assigned to that evening. */
export type Schedule = Record<DayKey, PersonId>

export type SwapStatus = 'pending' | 'accepted' | 'declined'

export interface SwapRequest {
  id: string
  from_person_id: PersonId
  from_day: DayKey
  to_person_id: PersonId
  to_day: DayKey
  status: SwapStatus
  created_at: string
}

export function dayLabel(day: DayKey): string {
  return DAYS.find((d) => d.key === day)?.label ?? day
}
