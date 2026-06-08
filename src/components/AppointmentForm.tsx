import { useState } from 'react'

export function AppointmentForm({
  onAdd,
}: {
  onAdd: (v: { title: string; time: string | null; notes: string | null }) => void
}) {
  const [title, setTitle] = useState('')
  const [time, setTime] = useState('')
  const [notes, setNotes] = useState('')

  function submit() {
    const t = title.trim()
    if (!t) return
    onAdd({ title: t, time: time || null, notes: notes.trim() || null })
    setTitle('')
    setTime('')
    setNotes('')
  }

  return (
    <div className="appt-form">
      <label className="field">
        <span>What's happening?</span>
        <input
          type="text"
          value={title}
          placeholder="e.g. Doctor's appointment"
          onChange={(e) => setTitle(e.target.value)}
        />
      </label>
      <label className="field">
        <span>Time (optional)</span>
        <input type="time" value={time} onChange={(e) => setTime(e.target.value)} />
      </label>
      <label className="field">
        <span>Notes (optional)</span>
        <textarea
          rows={2}
          value={notes}
          placeholder="e.g. Bring her medication list"
          onChange={(e) => setNotes(e.target.value)}
        />
      </label>
      <button className="btn primary block" disabled={!title.trim()} onClick={submit}>
        Add to this day
      </button>
    </div>
  )
}
