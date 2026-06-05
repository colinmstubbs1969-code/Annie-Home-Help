import { Avatar } from './Avatar'
import type { Person, PersonId } from '../lib/types'

export function UserPicker({
  people,
  onPick,
}: {
  people: Person[]
  onPick: (id: PersonId) => void
}) {
  return (
    <div className="screen welcome">
      <h1 className="app-title">Annie Home Help</h1>
      <p className="subtitle">Who are you?</p>
      <div className="user-grid">
        {people.map((p) => (
          <button
            key={p.id}
            className="user-choice"
            onClick={() => onPick(p.id)}
          >
            <Avatar person={p} size={96} />
            <span>{p.name}</span>
          </button>
        ))}
      </div>
      <p className="hint">Tap your photo. You can switch later in Settings.</p>
    </div>
  )
}
