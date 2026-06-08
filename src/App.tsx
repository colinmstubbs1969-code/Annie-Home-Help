import { useCallback, useEffect, useMemo, useState } from 'react'
import { store, type AppState } from './lib/data'
import type { Person, PersonId } from './lib/types'
import { photoFor } from './lib/defaults'
import {
  effectiveCarer,
  startOfWeekMondayISO,
  todayISO,
  weekDatesISO,
} from './lib/dates'
import { dayInfo, type DayContext } from './lib/dayinfo'
import { AppMenu, type View } from './components/AppMenu'
import { DayList } from './components/DayList'
import { OutlookView } from './components/OutlookView'
import { CalendarView } from './components/CalendarView'
import { DayDetailSheet } from './components/DayDetailSheet'
import { SwapRequestModal } from './components/SwapRequestModal'
import { CoverRequestModal } from './components/CoverRequestModal'
import { RequestsInbox } from './components/RequestsInbox'
import { ShoppingListView } from './components/ShoppingListView'
import { UserPicker } from './components/UserPicker'
import { Settings } from './components/Settings'

const ME_KEY = 'annie-home-help.me'
const OUTLOOK_WEEKS = 13 // ~3 months
const MONTHS_WINDOW = 3

export default function App() {
  const [state, setState] = useState<AppState | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [me, setMe] = useState<PersonId | null>(
    () => localStorage.getItem(ME_KEY) as PersonId | null,
  )
  const [view, setView] = useState<View>('week')
  const [menuOpen, setMenuOpen] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [swapFromDate, setSwapFromDate] = useState<string | null>(null)
  const [coverDate, setCoverDate] = useState<string | null>(null)
  const [dayDetailDate, setDayDetailDate] = useState<string | null>(null)

  const refresh = useCallback(() => {
    store
      .load()
      .then(setState)
      .catch((e) => setError(e.message ?? String(e)))
  }, [])

  useEffect(() => {
    refresh()
    return store.subscribe(refresh)
  }, [refresh])

  const peopleById = useMemo(() => {
    const map = {} as Record<PersonId, Person>
    state?.people.forEach((p) => (map[p.id] = p))
    return map
  }, [state])

  const overrideMap = useMemo(() => {
    const map: Record<string, PersonId> = {}
    state?.overrides.forEach((o) => (map[o.date] = o.person_id))
    return map
  }, [state])

  const todayIso = todayISO()
  const weekStart = startOfWeekMondayISO(todayIso)

  function pickUser(id: PersonId) {
    localStorage.setItem(ME_KEY, id)
    setMe(id)
    setShowSettings(false)
  }

  async function confirmSwap(toDate: string) {
    if (!state || !me || !swapFromDate) return
    await store.createSwapRequest({
      from_person_id: me,
      from_date: swapFromDate,
      to_person_id: effectiveCarer(toDate, state.schedule, overrideMap),
      to_date: toDate,
    })
    setSwapFromDate(null)
    refresh()
  }

  async function confirmCover() {
    if (!me || !coverDate) return
    await store.createCoverRequest({ date: coverDate, requester_id: me })
    setCoverDate(null)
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
  async function coverFor(id: string) {
    if (!me) return
    await store.acceptCover(id, me)
    refresh()
  }
  async function cancelCover(id: string) {
    await store.cancelCover(id)
    refresh()
  }
  async function addEvent(v: { title: string; time: string | null; notes: string | null }) {
    if (!me || !dayDetailDate) return
    await store.addEvent({ ...v, date: dayDetailDate, created_by: me })
    refresh()
  }
  async function deleteEvent(id: string) {
    await store.deleteEvent(id)
    refresh()
  }
  async function changePhoto(file: File) {
    if (!me) return
    await store.updatePhoto(me, file)
    refresh()
  }
  async function setShopItem(name: string, qty: number) {
    if (!me) return
    await store.setShoppingItem(weekStart, name, qty, me)
    refresh()
  }
  async function addCustomItem(name: string, qty: number) {
    if (!me) return
    await store.addProduce(name)
    await store.setShoppingItem(weekStart, name, qty, me)
    refresh()
  }
  async function confirmShopping() {
    if (!me) return
    await store.confirmShoppingWeek(weekStart, me)
    refresh()
  }

  // Entry points that may come from the day-detail sheet — close it first.
  function openSwap(date: string) {
    setDayDetailDate(null)
    setSwapFromDate(date)
  }
  function openCover(date: string) {
    setDayDetailDate(null)
    setCoverDate(date)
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

  const ctx: DayContext = {
    me,
    todayIso,
    schedule: state.schedule,
    overrideMap,
    peopleById,
    covers: state.covers,
    requests: state.requests,
  }

  const pendingSwaps = state.requests.filter((r) => r.status === 'pending')
  const incomingSwaps = pendingSwaps.filter((r) => r.to_person_id === me)
  const myPendingSwaps = pendingSwaps.filter((r) => r.from_person_id === me)
  const openCoversAll = state.covers.filter((c) => c.status === 'open')
  const openCovers = openCoversAll.filter((c) => c.requester_id !== me)
  const myOpenCovers = openCoversAll.filter((c) => c.requester_id === me)
  const badge = incomingSwaps.length + openCovers.length

  const inbox = (
    <RequestsInbox
      incomingSwaps={incomingSwaps}
      openCovers={openCovers}
      myPendingSwaps={myPendingSwaps}
      myOpenCovers={myOpenCovers}
      peopleById={peopleById}
      onAccept={accept}
      onDecline={decline}
      onCover={coverFor}
      onCancelCover={cancelCover}
    />
  )

  return (
    <div className="app">
      <header className="app-header">
        <button
          className="menu-btn"
          aria-label="Menu"
          onClick={() => setMenuOpen(true)}
        >
          ☰
        </button>
        <div className="header-titles">
          <h1>Annie Home Help</h1>
          <p>Evening visit rota</p>
        </div>
        <button
          className="settings-btn"
          aria-label="Settings"
          onClick={() => setShowSettings(true)}
        >
          <img className="avatar small" src={photoFor(peopleById[me])} alt={peopleById[me].name} />
          {badge > 0 && <span className="badge">{badge}</span>}
        </button>
      </header>

      <main className="content">
        {view === 'week' && (
          <>
            {inbox}
            <h2 className="section-title">This week</h2>
            <DayList
              dates={weekDatesISO(weekStart)}
              ctx={ctx}
              onRequestSwap={setSwapFromDate}
              onRequestCover={setCoverDate}
            />
            <p className="footer-note">
              You are <strong>{peopleById[me].name}</strong>. Tap ☰ for the outlook and
              calendar, or your photo (top right) for settings.
            </p>
          </>
        )}

        {view === 'outlook' && (
          <>
            {inbox}
            <OutlookView
              weekStart={weekStart}
              weeks={OUTLOOK_WEEKS}
              ctx={ctx}
              onRequestSwap={setSwapFromDate}
              onRequestCover={setCoverDate}
            />
          </>
        )}

        {view === 'calendar' && (
          <CalendarView
            todayIso={todayIso}
            monthsWindow={MONTHS_WINDOW}
            schedule={state.schedule}
            overrideMap={overrideMap}
            peopleById={peopleById}
            events={state.events}
            onDayTap={setDayDetailDate}
          />
        )}

        {view === 'shopping' && (
          <ShoppingListView
            weekStart={weekStart}
            produce={state.produce}
            items={state.shoppingItems}
            shoppingWeek={state.shoppingWeek}
            peopleById={peopleById}
            onSetItem={setShopItem}
            onAddCustom={addCustomItem}
            onConfirm={confirmShopping}
          />
        )}
      </main>

      {menuOpen && (
        <AppMenu
          current={view}
          onSelect={(v) => {
            setView(v)
            setMenuOpen(false)
          }}
          onClose={() => setMenuOpen(false)}
        />
      )}

      {swapFromDate && (
        <SwapRequestModal
          fromDate={swapFromDate}
          me={me}
          todayIso={todayIso}
          weekStart={weekStart}
          weeks={OUTLOOK_WEEKS}
          schedule={state.schedule}
          overrideMap={overrideMap}
          peopleById={peopleById}
          onCancel={() => setSwapFromDate(null)}
          onConfirm={confirmSwap}
        />
      )}

      {coverDate && (
        <CoverRequestModal
          date={coverDate}
          onCancel={() => setCoverDate(null)}
          onConfirm={confirmCover}
        />
      )}

      {dayDetailDate && (
        <DayDetailSheet
          dateIso={dayDetailDate}
          info={dayInfo(dayDetailDate, ctx)}
          coverReq={
            state.covers.find((c) => c.date === dayDetailDate && c.status === 'open') ?? null
          }
          events={state.events}
          peopleById={peopleById}
          me={me}
          onRequestSwap={openSwap}
          onRequestCover={openCover}
          onAcceptCover={coverFor}
          onAddEvent={addEvent}
          onDeleteEvent={deleteEvent}
          onClose={() => setDayDetailDate(null)}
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
