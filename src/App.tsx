import { useCallback, useEffect, useMemo, useState } from 'react'
import { store, type AppState } from './lib/data'
import { DAYS } from './lib/types'
import type { DayKey, Person, PersonId } from './lib/types'
import { photoFor } from './lib/defaults'
import { UserPicker } from './components/UserPicker'
import { DayCard } from './components/DayCard'
import { SwapRequestModal } from './components/SwapRequestModal'
import { SwapRequestsInbox } from './components/SwapRequestsInbox'
import { Settings } from './components/Settings'

const ME_KEY = 'annie-home-help.me'

const TODAY: DayKey = (['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const)[
  new Date().getDay()
]

export default function App() {
  const [state, setState] = useState<AppState | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [me, setMe] = useState<PersonId | null>(
    () => localStorage.getItem(ME_KEY) as PersonId | null,
  )
  const [swapFromDay, setSwapFromDay] = useState<DayKey | null>(null)
  const [showSettings, setShowSettings] = useState(false)

  const refresh = useCallback(() => {
    store
      .load()
      .then(setState)
      .catch((e) => setError(e.message ?? String(e)))
  }, [])

  useEffect(() => {
    refresh()
    const unsub = store.subscribe(refresh)
    return unsub
  }, [refresh])

  const peopleById = useMemo(() => {
    const map = {} as Record<PersonId, Person>
    state?.people.forEach((p) => (map[p.id] = p))
    return map
  }, [state])

  function pickUser(id: PersonId) {
    localStorage.setItem(ME_KEY, id)
    setMe(id)
    setShowSettings(false)
  }

  async function confirmSwap(toDay: DayKey) {
    if (!state || !me || !swapFromDay) return
    await store.createSwapRequest({
      from_person_id: me,
      from_day: swapFromDay,
      to_person_id: state.schedule[toDay],
      to_day: toDay,
    })
    setSwapFromDay(null)
    refresh()
  }

  async function accept(id: string) {
    await store.acceptSwap(id)
    refresh()
  }
  async function decline(id: string) {
    await store.declineSwap(id)
    refresh()
  }
  async function changePhoto(file: File) {
    if (!me) return
    await store.updatePhoto(me, file)
    refresh()
  }

  if (error) {
    return (
      <div className="screen">
        <h1 className="app-title">Annie Home Help</h1>
        <p className="error">Something went wrong: {error}</p>
      </div>
    )
  }

  if (!state) {
    return (
      <div className="screen center">
        <p>Loading…</p>
      </div>
    )
  }

  if (!me || !peopleById[me]) {
    return <UserPicker people={state.people} onPick={pickUser} />
  }

  const pending = state.requests.filter((r) => r.status === 'pending')
  const incoming = pending.filter((r) => r.to_person_id === me)
  const outgoing = pending.filter((r) => r.from_person_id === me)
  const outgoingDays = new Set(outgoing.map((r) => r.from_day))

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-titles">
          <h1>Annie Home Help</h1>
          <p>Evening visit rota</p>
        </div>
        <button
          className="settings-btn"
          aria-label="Settings"
          onClick={() => setShowSettings(true)}
        >
          <img
            className="avatar small"
            src={photoFor(peopleById[me])}
            alt={peopleById[me].name}
          />
          {incoming.length > 0 && (
            <span className="badge">{incoming.length}</span>
          )}
        </button>
      </header>

      <main className="content">
        <SwapRequestsInbox
          incoming={incoming}
          outgoing={outgoing}
          peopleById={peopleById}
          onAccept={accept}
          onDecline={decline}
        />

        <h2 className="section-title">This week</h2>
        <div className="week">
          {DAYS.map((d) => {
            const carer = peopleById[state.schedule[d.key]]
            return (
              <DayCard
                key={d.key}
                dayKey={d.key}
                dayLabel={d.label}
                carer={carer}
                isToday={d.key === TODAY}
                isMine={carer.id === me}
                hasOutgoing={outgoingDays.has(d.key)}
                onRequestSwap={setSwapFromDay}
              />
            )
          })}
        </div>
        <p className="footer-note">
          You are <strong>{peopleById[me].name}</strong>. Tap your photo (top
          right) to change it or switch user.
        </p>
      </main>

      {swapFromDay && (
        <SwapRequestModal
          fromDay={swapFromDay}
          schedule={state.schedule}
          peopleById={peopleById}
          onCancel={() => setSwapFromDay(null)}
          onConfirm={confirmSwap}
        />
      )}

      {showSettings && (
        <Settings
          me={peopleById[me]}
          people={state.people}
          cloudMode={store.mode === 'cloud'}
          onChangePhoto={changePhoto}
          onSwitchUser={pickUser}
          onClose={() => setShowSettings(false)}
        />
      )}
    </div>
  )
}
