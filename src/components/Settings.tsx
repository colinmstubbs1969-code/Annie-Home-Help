import { useRef, useState } from 'react'
import { Avatar } from './Avatar'
import type { Person, PersonId } from '../lib/types'

export function Settings({
  me,
  people,
  cloudMode,
  onChangePhoto,
  onSwitchUser,
  onClose,
}: {
  me: Person
  people: Person[]
  cloudMode: boolean
  onChangePhoto: (file: File) => Promise<void>
  onSwitchUser: (id: PersonId) => void
  onClose: () => void
}) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setBusy(true)
    try {
      await onChangePhoto(file)
    } finally {
      setBusy(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2>Settings</h2>

        <div className="settings-block">
          <h3>Your photo</h3>
          <div className="photo-edit-row">
            <Avatar person={me} size={72} />
            <div>
              <button
                className="btn primary"
                disabled={busy}
                onClick={() => fileRef.current?.click()}
              >
                {busy ? 'Updating…' : 'Change my photo'}
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                capture="user"
                hidden
                onChange={handleFile}
              />
            </div>
          </div>
        </div>

        <div className="settings-block">
          <h3>Switch user</h3>
          <p className="hint">Choose who is using this phone.</p>
          <div className="switch-grid">
            {people.map((p) => (
              <button
                key={p.id}
                className={`switch-choice${p.id === me.id ? ' current' : ''}`}
                onClick={() => onSwitchUser(p.id)}
              >
                <Avatar person={p} size={44} />
                <span>{p.name}</span>
              </button>
            ))}
          </div>
        </div>

        <p className="hint mode-note">
          {cloudMode
            ? 'Cloud sync is on — everyone sees the same rota.'
            : 'Local mode — this rota is saved on this device only. Add Supabase keys to sync across phones.'}
        </p>

        <div className="modal-actions">
          <button className="btn primary block" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  )
}
