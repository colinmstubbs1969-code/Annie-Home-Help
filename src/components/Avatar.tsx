import { photoFor } from '../lib/defaults'
import type { Person } from '../lib/types'

export function Avatar({
  person,
  size = 56,
}: {
  person: Person
  size?: number
}) {
  return (
    <img
      className="avatar"
      src={photoFor(person)}
      alt={person.name}
      width={size}
      height={size}
      style={{ width: size, height: size }}
    />
  )
}
