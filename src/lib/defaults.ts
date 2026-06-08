import type { Person, PersonId, Produce, Schedule } from './types'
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

/** Predefined produce catalogue (from Colin's "shopping items" document). */
const PRODUCE_SEED: { name: string; default_qty: number }[] = [
  { name: 'Bottle of Whiskey', default_qty: 1 },
  { name: 'Lemonade', default_qty: 6 },
  { name: 'Diet Coke', default_qty: 6 },
  { name: 'Two Pints of Full Fat Milk', default_qty: 1 },
  { name: 'Crème Caramels', default_qty: 4 },
  { name: 'Yogurts', default_qty: 4 },
  { name: 'Trifles', default_qty: 2 },
  { name: 'Sliced Ham', default_qty: 1 },
  { name: 'Sliced Chicken', default_qty: 1 },
  { name: 'Sliced Beef', default_qty: 1 },
  { name: 'Eggs', default_qty: 6 },
  { name: '1-pack Medium Cheddar Cheese', default_qty: 1 },
  { name: 'Tin of Salmon', default_qty: 1 },
  { name: 'Small Wholemeal Loaf', default_qty: 1 },
  { name: 'Box of Cakes', default_qty: 1 },
  { name: 'Toilet Rolls', default_qty: 1 },
  { name: 'Kitchen Roll', default_qty: 1 },
  { name: 'Bleach', default_qty: 1 },
  { name: 'Honey', default_qty: 1 },
  { name: 'Silver Foil', default_qty: 1 },
  { name: 'Clingfilm', default_qty: 1 },
  { name: 'Ready Meal', default_qty: 1 },
  { name: 'Lettuce', default_qty: 1 },
  { name: 'Beetroot', default_qty: 1 },
  { name: 'Cucumber', default_qty: 1 },
  { name: 'Tomatoes (on the vine)', default_qty: 1 },
  { name: 'Spring Onion', default_qty: 1 },
  { name: 'Onion', default_qty: 1 },
  { name: 'Banana', default_qty: 1 },
  { name: 'Grapes', default_qty: 1 },
]

export const DEFAULT_PRODUCE: Produce[] = PRODUCE_SEED.map((p, i) => ({
  id: `seed-${i}`,
  name: p.name,
  default_qty: p.default_qty,
  sort_order: i,
}))
