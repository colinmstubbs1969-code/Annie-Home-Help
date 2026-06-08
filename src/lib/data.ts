import { supabase, isCloudConfigured } from './supabase'
import { DEFAULT_PEOPLE, DEFAULT_PRODUCE, DEFAULT_SCHEDULE } from './defaults'
import { effectiveCarer, startOfWeekMondayISO, todayISO } from './dates'
import type {
  CalendarEvent,
  CoverRequest,
  DateOverride,
  Person,
  PersonId,
  Produce,
  Schedule,
  ShoppingItem,
  ShoppingWeek,
  SwapRequest,
} from './types'

export interface AppState {
  people: Person[]
  schedule: Schedule
  overrides: DateOverride[]
  requests: SwapRequest[]
  covers: CoverRequest[]
  events: CalendarEvent[]
  produce: Produce[]
  shoppingItems: ShoppingItem[] // current week only
  shoppingWeek: ShoppingWeek | null // current week status
}

/** Monday of the current shopping week. */
export function currentWeekStart(): string {
  return startOfWeekMondayISO(todayISO())
}

export interface SwapInput {
  from_person_id: PersonId
  from_date: string
  to_person_id: PersonId
  to_date: string
}

export interface EventInput {
  date: string
  title: string
  time: string | null
  notes: string | null
  created_by: PersonId
}

export interface DataStore {
  load(): Promise<AppState>
  createSwapRequest(input: SwapInput): Promise<void>
  acceptSwap(requestId: string): Promise<void>
  declineSwap(requestId: string): Promise<void>
  createCoverRequest(input: { date: string; requester_id: PersonId }): Promise<void>
  acceptCover(requestId: string, volunteerId: PersonId): Promise<void>
  cancelCover(requestId: string): Promise<void>
  addEvent(input: EventInput): Promise<void>
  deleteEvent(eventId: string): Promise<void>
  updatePhoto(personId: PersonId, file: File): Promise<void>
  savePushSubscription(
    personId: PersonId,
    endpoint: string,
    subscription: unknown,
  ): Promise<void>
  removePushSubscription(endpoint: string): Promise<void>
  setShoppingItem(
    weekStart: string,
    name: string,
    quantity: number,
    addedBy: PersonId,
  ): Promise<void>
  removeShoppingItem(weekStart: string, name: string): Promise<void>
  addProduce(name: string): Promise<void>
  confirmShoppingWeek(weekStart: string, by: PersonId): Promise<void>
  subscribe(onChange: () => void): () => void
  readonly mode: 'cloud' | 'local'
}

/** Local-only persisted shape: keeps ALL weeks; load() derives the current-week view. */
type LocalState = Omit<AppState, 'shoppingItems' | 'shoppingWeek'> & {
  shoppingItems: ShoppingItem[]
  shoppingWeeks: ShoppingWeek[]
}

function overrideMapOf(overrides: DateOverride[]): Record<string, PersonId> {
  const map: Record<string, PersonId> = {}
  for (const o of overrides) map[o.date] = o.person_id
  return map
}

/* -------------------------------------------------------------------------- */
/*  Local (single-device) store — backed by localStorage                       */
/* -------------------------------------------------------------------------- */

const LS_KEY = 'annie-home-help.state.v2'
const LOCAL_CHANGE_EVENT = 'annie-home-help:changed'

function readFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })
}

class LocalStore implements DataStore {
  readonly mode = 'local' as const

  private read(): LocalState {
    const raw = localStorage.getItem(LS_KEY)
    if (raw) {
      try {
        const s = JSON.parse(raw) as LocalState
        // Defensive: ensure all collections exist.
        s.overrides ??= []
        s.requests ??= []
        s.covers ??= []
        s.events ??= []
        s.produce ??= DEFAULT_PRODUCE.map((p) => ({ ...p }))
        s.shoppingItems ??= []
        s.shoppingWeeks ??= []
        return s
      } catch {
        /* fall through to seed */
      }
    }
    const seeded: LocalState = {
      people: DEFAULT_PEOPLE.map((p) => ({ ...p })),
      schedule: { ...DEFAULT_SCHEDULE },
      overrides: [],
      requests: [],
      covers: [],
      events: [],
      produce: DEFAULT_PRODUCE.map((p) => ({ ...p })),
      shoppingItems: [],
      shoppingWeeks: [],
    }
    this.write(seeded)
    return seeded
  }

  private write(state: LocalState) {
    localStorage.setItem(LS_KEY, JSON.stringify(state))
    window.dispatchEvent(new Event(LOCAL_CHANGE_EVENT))
  }

  private setOverride(state: LocalState, date: string, person: PersonId, reason: 'swap' | 'cover') {
    const existing = state.overrides.find((o) => o.date === date)
    if (existing) {
      existing.person_id = person
      existing.reason = reason
    } else {
      state.overrides.push({ date, person_id: person, reason })
    }
  }

  async load(): Promise<AppState> {
    const s = this.read()
    const cw = currentWeekStart()
    return {
      people: s.people,
      schedule: s.schedule,
      overrides: s.overrides,
      requests: s.requests,
      covers: s.covers,
      events: s.events,
      produce: s.produce,
      shoppingItems: s.shoppingItems.filter((i) => i.week_start === cw),
      shoppingWeek: s.shoppingWeeks.find((w) => w.week_start === cw) ?? null,
    }
  }

  async createSwapRequest(input: SwapInput): Promise<void> {
    const state = this.read()
    state.requests.unshift({
      id: crypto.randomUUID(),
      status: 'pending',
      created_at: new Date().toISOString(),
      ...input,
    })
    this.write(state)
  }

  async acceptSwap(requestId: string): Promise<void> {
    const state = this.read()
    const req = state.requests.find((r) => r.id === requestId)
    if (!req || req.status !== 'pending') return
    const map = overrideMapOf(state.overrides)
    // Swap whoever is currently effective on each date (robust to prior changes).
    const carerFrom = effectiveCarer(req.from_date, state.schedule, map)
    const carerTo = effectiveCarer(req.to_date, state.schedule, map)
    this.setOverride(state, req.from_date, carerTo, 'swap')
    this.setOverride(state, req.to_date, carerFrom, 'swap')
    req.status = 'accepted'
    this.write(state)
  }

  async declineSwap(requestId: string): Promise<void> {
    const state = this.read()
    const req = state.requests.find((r) => r.id === requestId)
    if (!req || req.status !== 'pending') return
    req.status = 'declined'
    this.write(state)
  }

  async createCoverRequest(input: { date: string; requester_id: PersonId }): Promise<void> {
    const state = this.read()
    state.covers.unshift({
      id: crypto.randomUUID(),
      date: input.date,
      requester_id: input.requester_id,
      status: 'open',
      covered_by: null,
      created_at: new Date().toISOString(),
    })
    this.write(state)
  }

  async acceptCover(requestId: string, volunteerId: PersonId): Promise<void> {
    const state = this.read()
    const cover = state.covers.find((c) => c.id === requestId)
    if (!cover || cover.status !== 'open') return // first-to-accept wins
    this.setOverride(state, cover.date, volunteerId, 'cover')
    cover.status = 'covered'
    cover.covered_by = volunteerId
    this.write(state)
  }

  async cancelCover(requestId: string): Promise<void> {
    const state = this.read()
    const cover = state.covers.find((c) => c.id === requestId)
    if (!cover || cover.status !== 'open') return
    cover.status = 'cancelled'
    this.write(state)
  }

  async addEvent(input: EventInput): Promise<void> {
    const state = this.read()
    state.events.push({
      id: crypto.randomUUID(),
      created_at: new Date().toISOString(),
      ...input,
    })
    this.write(state)
  }

  async deleteEvent(eventId: string): Promise<void> {
    const state = this.read()
    state.events = state.events.filter((e) => e.id !== eventId)
    this.write(state)
  }

  async updatePhoto(personId: PersonId, file: File): Promise<void> {
    const dataUrl = await readFile(file)
    const state = this.read()
    const person = state.people.find((p) => p.id === personId)
    if (person) person.photo_url = dataUrl
    this.write(state)
  }

  // Push needs the server-side sender, so it's a no-op in local mode.
  async savePushSubscription(
    _personId: PersonId,
    _endpoint: string,
    _subscription: unknown,
  ): Promise<void> {}
  async removePushSubscription(_endpoint: string): Promise<void> {}

  async setShoppingItem(
    weekStart: string,
    name: string,
    quantity: number,
    addedBy: PersonId,
  ): Promise<void> {
    const s = this.read()
    if (quantity <= 0) {
      s.shoppingItems = s.shoppingItems.filter(
        (i) => !(i.week_start === weekStart && i.name === name),
      )
    } else {
      const existing = s.shoppingItems.find(
        (i) => i.week_start === weekStart && i.name === name,
      )
      if (existing) existing.quantity = quantity
      else
        s.shoppingItems.push({
          id: crypto.randomUUID(),
          week_start: weekStart,
          name,
          quantity,
          added_by: addedBy,
        })
    }
    this.write(s)
  }

  async removeShoppingItem(weekStart: string, name: string): Promise<void> {
    const s = this.read()
    s.shoppingItems = s.shoppingItems.filter(
      (i) => !(i.week_start === weekStart && i.name === name),
    )
    this.write(s)
  }

  async addProduce(name: string): Promise<void> {
    const s = this.read()
    if (!s.produce.some((p) => p.name.toLowerCase() === name.toLowerCase())) {
      const maxOrder = s.produce.reduce((m, p) => Math.max(m, p.sort_order), 0)
      s.produce.push({
        id: crypto.randomUUID(),
        name,
        default_qty: 1,
        sort_order: maxOrder + 1,
      })
    }
    this.write(s)
  }

  async confirmShoppingWeek(weekStart: string, by: PersonId): Promise<void> {
    const s = this.read()
    const existing = s.shoppingWeeks.find((w) => w.week_start === weekStart)
    const now = new Date().toISOString()
    if (existing) {
      existing.status = 'confirmed'
      existing.confirmed_by = by
      existing.confirmed_at = now
    } else {
      s.shoppingWeeks.push({
        week_start: weekStart,
        status: 'confirmed',
        confirmed_by: by,
        confirmed_at: now,
      })
    }
    this.write(s)
  }

  subscribe(onChange: () => void): () => void {
    const handler = () => onChange()
    window.addEventListener(LOCAL_CHANGE_EVENT, handler)
    window.addEventListener('storage', handler)
    return () => {
      window.removeEventListener(LOCAL_CHANGE_EVENT, handler)
      window.removeEventListener('storage', handler)
    }
  }
}

/* -------------------------------------------------------------------------- */
/*  Cloud store — backed by Supabase (Postgres + Storage + Realtime)           */
/* -------------------------------------------------------------------------- */

class CloudStore implements DataStore {
  readonly mode = 'cloud' as const

  async load(): Promise<AppState> {
    const sb = supabase!
    const cw = currentWeekStart()
    const [people, schedule, overrides, requests, covers, events, produce, sItems, sWeek] =
      await Promise.all([
        sb.from('people').select('*').order('sort_order'),
        sb.from('schedule').select('*'),
        sb.from('date_overrides').select('*'),
        sb.from('swap_requests').select('*').order('created_at', { ascending: false }),
        sb.from('cover_requests').select('*').order('created_at', { ascending: false }),
        sb.from('calendar_events').select('*').order('created_at', { ascending: true }),
        sb.from('produce').select('*').order('sort_order'),
        sb.from('shopping_items').select('*').eq('week_start', cw),
        sb.from('shopping_weeks').select('*').eq('week_start', cw).maybeSingle(),
      ])

    // Core tables are required; shopping tables degrade gracefully if not yet created
    // (i.e. before shopping-setup.sql has been run) so the rest of the app still loads.
    for (const r of [people, schedule, overrides, requests, covers, events]) {
      if (r.error) throw r.error
    }

    const sched = { ...DEFAULT_SCHEDULE }
    for (const row of schedule.data as { day: keyof Schedule; person_id: PersonId }[]) {
      sched[row.day] = row.person_id
    }

    return {
      people: people.data as Person[],
      schedule: sched,
      overrides: overrides.data as DateOverride[],
      requests: requests.data as SwapRequest[],
      covers: covers.data as CoverRequest[],
      events: events.data as CalendarEvent[],
      produce: (produce.data as Produce[]) ?? [],
      shoppingItems: (sItems.data as ShoppingItem[]) ?? [],
      shoppingWeek: (sWeek.data as ShoppingWeek | null) ?? null,
    }
  }

  async createSwapRequest(input: SwapInput): Promise<void> {
    const { error } = await supabase!
      .from('swap_requests')
      .insert({ ...input, status: 'pending' })
    if (error) throw error
  }

  async acceptSwap(requestId: string): Promise<void> {
    const { error } = await supabase!.rpc('accept_swap', { request_id: requestId })
    if (error) throw error
  }

  async declineSwap(requestId: string): Promise<void> {
    const { error } = await supabase!
      .from('swap_requests')
      .update({ status: 'declined' })
      .eq('id', requestId)
    if (error) throw error
  }

  async createCoverRequest(input: { date: string; requester_id: PersonId }): Promise<void> {
    const { error } = await supabase!
      .from('cover_requests')
      .insert({ ...input, status: 'open' })
    if (error) throw error
  }

  async acceptCover(requestId: string, volunteerId: PersonId): Promise<void> {
    const { error } = await supabase!.rpc('accept_cover', {
      request_id: requestId,
      volunteer_id: volunteerId,
    })
    if (error) throw error
  }

  async cancelCover(requestId: string): Promise<void> {
    const { error } = await supabase!
      .from('cover_requests')
      .update({ status: 'cancelled' })
      .eq('id', requestId)
    if (error) throw error
  }

  async addEvent(input: EventInput): Promise<void> {
    const { error } = await supabase!.from('calendar_events').insert(input)
    if (error) throw error
  }

  async deleteEvent(eventId: string): Promise<void> {
    const { error } = await supabase!.from('calendar_events').delete().eq('id', eventId)
    if (error) throw error
  }

  async updatePhoto(personId: PersonId, file: File): Promise<void> {
    const sb = supabase!
    const ext = file.name.split('.').pop() || 'jpg'
    const path = `${personId}-${Date.now()}.${ext}`
    const up = await sb.storage
      .from('photos')
      .upload(path, file, { upsert: true, contentType: file.type })
    if (up.error) throw up.error
    const { data } = sb.storage.from('photos').getPublicUrl(path)
    const { error } = await sb
      .from('people')
      .update({ photo_url: data.publicUrl })
      .eq('id', personId)
    if (error) throw error
  }

  async savePushSubscription(
    personId: PersonId,
    endpoint: string,
    subscription: unknown,
  ): Promise<void> {
    const { error } = await supabase!
      .from('push_subscriptions')
      .upsert({ person_id: personId, endpoint, subscription }, { onConflict: 'endpoint' })
    if (error) throw error
  }

  async removePushSubscription(endpoint: string): Promise<void> {
    const { error } = await supabase!
      .from('push_subscriptions')
      .delete()
      .eq('endpoint', endpoint)
    if (error) throw error
  }

  async setShoppingItem(
    weekStart: string,
    name: string,
    quantity: number,
    addedBy: PersonId,
  ): Promise<void> {
    if (quantity <= 0) {
      await this.removeShoppingItem(weekStart, name)
      return
    }
    const { error } = await supabase!
      .from('shopping_items')
      .upsert(
        { week_start: weekStart, name, quantity, added_by: addedBy },
        { onConflict: 'week_start,name' },
      )
    if (error) throw error
  }

  async removeShoppingItem(weekStart: string, name: string): Promise<void> {
    const { error } = await supabase!
      .from('shopping_items')
      .delete()
      .eq('week_start', weekStart)
      .eq('name', name)
    if (error) throw error
  }

  async addProduce(name: string): Promise<void> {
    const { error } = await supabase!
      .from('produce')
      .upsert({ name, default_qty: 1, sort_order: 999 }, {
        onConflict: 'name',
        ignoreDuplicates: true,
      })
    if (error) throw error
  }

  async confirmShoppingWeek(weekStart: string, by: PersonId): Promise<void> {
    const { error } = await supabase!.from('shopping_weeks').upsert(
      {
        week_start: weekStart,
        status: 'confirmed',
        confirmed_by: by,
        confirmed_at: new Date().toISOString(),
      },
      { onConflict: 'week_start' },
    )
    if (error) throw error
  }

  subscribe(onChange: () => void): () => void {
    const tables = [
      'schedule',
      'people',
      'date_overrides',
      'swap_requests',
      'cover_requests',
      'calendar_events',
      'produce',
      'shopping_items',
      'shopping_weeks',
    ]
    let channel = supabase!.channel('annie-changes')
    for (const table of tables) {
      channel = channel.on(
        'postgres_changes',
        { event: '*', schema: 'public', table },
        () => onChange(),
      )
    }
    channel.subscribe()
    return () => {
      supabase!.removeChannel(channel)
    }
  }
}

export const store: DataStore = isCloudConfigured ? new CloudStore() : new LocalStore()
