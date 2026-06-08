import { effectiveCarer } from './dates'
import type {
  CoverRequest,
  Person,
  PersonId,
  Schedule,
  SwapRequest,
} from './types'

export interface DayContext {
  me: PersonId
  todayIso: string
  schedule: Schedule
  overrideMap: Record<string, PersonId>
  peopleById: Record<PersonId, Person>
  covers: CoverRequest[]
  requests: SwapRequest[]
}

export interface DayInfo {
  carer: Person
  isToday: boolean
  isMine: boolean
  isPast: boolean
  openCover: boolean // someone else needs cover on this day (you could fill it)
  outgoingSwap: boolean // you have a pending swap out for this day
  outgoingCover: boolean // you have an open cover request for this day
}

export function dayInfo(dateIso: string, ctx: DayContext): DayInfo {
  const carerId = effectiveCarer(dateIso, ctx.schedule, ctx.overrideMap)
  const openCoverReq = ctx.covers.find((c) => c.date === dateIso && c.status === 'open')
  return {
    carer: ctx.peopleById[carerId],
    isToday: dateIso === ctx.todayIso,
    isMine: carerId === ctx.me,
    isPast: dateIso < ctx.todayIso,
    openCover: !!openCoverReq && openCoverReq.requester_id !== ctx.me,
    outgoingCover: !!openCoverReq && openCoverReq.requester_id === ctx.me,
    outgoingSwap: ctx.requests.some(
      (r) =>
        r.status === 'pending' &&
        r.from_person_id === ctx.me &&
        r.from_date === dateIso,
    ),
  }
}
