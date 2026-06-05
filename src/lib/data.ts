import { supabase, isCloudConfigured } from './supabase'
import {
  DEFAULT_PEOPLE,
  DEFAULT_SCHEDULE,
} from './defaults'
import type {
  DayKey,
  Person,
  PersonId,
  Schedule,
  SwapRequest,
} from './types'

export interface AppState {
  people: Person[]
  schedule: Schedule
  requests: SwapRequest[]
}

export interface DataStore {
  load(): Promise<AppState>
  createSwapRequest(input: {
    from_person_id: PersonId
    from_day: DayKey
    to_person_id: PersonId
    to_day: DayKey
  }): Promise<void>
  acceptSwap(requestId: string): Promise<void>
  declineSwap(requestId: string): Promise<void>
  updatePhoto(personId: PersonId, file: File): Promise<void>
  /** Register for change notifications. Returns an unsubscribe function. */
  subscribe(onChange: () => void): () => void
  readonly mode: 'cloud' | 'local'
}

/* -------------------------------------------------------------------------- */
/*  Local (single-device) store — backed by localStorage                       */
/* -------------------------------------------------------------------------- */

const LS_KEY = 'annie-home-help.state.v1'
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

  private read(): AppState {
    const raw = localStorage.getItem(LS_KEY)
    if (raw) {
      try {
        return JSON.parse(raw) as AppState
      } catch {
        /* fall through to seed */
      }
    }
    const seeded: AppState = {
      people: DEFAULT_PEOPLE.map((p) => ({ ...p })),
      schedule: { ...DEFAULT_SCHEDULE },
      requests: [],
    }
    this.write(seeded)
    return seeded
  }

  private write(state: AppState) {
    localStorage.setItem(LS_KEY, JSON.stringify(state))
    window.dispatchEvent(new Event(LOCAL_CHANGE_EVENT))
  }

  async load(): Promise<AppState> {
    return this.read()
  }

  async createSwapRequest(input: {
    from_person_id: PersonId
    from_day: DayKey
    to_person_id: PersonId
    to_day: DayKey
  }): Promise<void> {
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
    // Swap the two days' assignments.
    const a = state.schedule[req.from_day]
    state.schedule[req.from_day] = state.schedule[req.to_day]
    state.schedule[req.to_day] = a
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

  async updatePhoto(personId: PersonId, file: File): Promise<void> {
    const dataUrl = await readFile(file)
    const state = this.read()
    const person = state.people.find((p) => p.id === personId)
    if (person) person.photo_url = dataUrl
    this.write(state)
  }

  subscribe(onChange: () => void): () => void {
    const handler = () => onChange()
    window.addEventListener(LOCAL_CHANGE_EVENT, handler)
    // Cross-tab updates on the same device.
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
    const [people, schedule, requests] = await Promise.all([
      sb.from('people').select('*').order('sort_order'),
      sb.from('schedule').select('*'),
      sb
        .from('swap_requests')
        .select('*')
        .order('created_at', { ascending: false }),
    ])

    if (people.error) throw people.error
    if (schedule.error) throw schedule.error
    if (requests.error) throw requests.error

    const sched = { ...DEFAULT_SCHEDULE }
    for (const row of schedule.data as { day: DayKey; person_id: PersonId }[]) {
      sched[row.day] = row.person_id
    }

    return {
      people: people.data as Person[],
      schedule: sched,
      requests: requests.data as SwapRequest[],
    }
  }

  async createSwapRequest(input: {
    from_person_id: PersonId
    from_day: DayKey
    to_person_id: PersonId
    to_day: DayKey
  }): Promise<void> {
    const { error } = await supabase!
      .from('swap_requests')
      .insert({ ...input, status: 'pending' })
    if (error) throw error
  }

  async acceptSwap(requestId: string): Promise<void> {
    // Atomic two-row swap handled by a Postgres function (see schema.sql).
    const { error } = await supabase!.rpc('accept_swap', {
      request_id: requestId,
    })
    if (error) throw error
  }

  async declineSwap(requestId: string): Promise<void> {
    const { error } = await supabase!
      .from('swap_requests')
      .update({ status: 'declined' })
      .eq('id', requestId)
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

  subscribe(onChange: () => void): () => void {
    const channel = supabase!
      .channel('annie-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'schedule' },
        () => onChange(),
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'swap_requests' },
        () => onChange(),
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'people' },
        () => onChange(),
      )
      .subscribe()

    return () => {
      supabase!.removeChannel(channel)
    }
  }
}

export const store: DataStore = isCloudConfigured
  ? new CloudStore()
  : new LocalStore()
