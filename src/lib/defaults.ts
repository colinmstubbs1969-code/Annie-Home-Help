import type { Person, PersonId, Schedule } from './types'
import colinPhoto from '../assets/people/colin.png'
import nicolaPhoto from '../assets/people/nicola.png'
import danPhoto from '../assets/people/dan.png'
import janePhoto from '../assets/people/jane.png'

/** Bundled default photos extracted from the supplied Word document. */
export const DEFAULT_PHOTOS: Record<PersonId, string> = {
  colin: colinPhoto,
  nicola: nicolaPhoto,
  dan: danPhoto,
  jane: janePhoto,
}

export const DEFAULT_PEOPLE: Person[] = [
  { id: 'colin', name: 'Colin', photo_url: null, sort_order: 0 },
  { id: 'nicola', name: 'Nicola', photo_url: null, sort_order: 1 },
  { id: 'dan', name: 'Dan', photo_url: null, sort_order: 2 },
  { id: 'jane', name: 'Jane', photo_url: null, sort_order: 3 },
]

/** Starting rota supplied by Colin. */
export const DEFAULT_SCHEDULE: Schedule = {
  mon: 'jane',
  tue: 'nicola',
  wed: 'jane',
  thu: 'dan',
  fri: 'colin',
  sat: 'jane',
  sun: 'colin',
}

/** Resolve the photo to show for a person: their uploaded one, else the default. */
export function photoFor(person: Person): string {
  return person.photo_url ?? DEFAULT_PHOTOS[person.id]
}
