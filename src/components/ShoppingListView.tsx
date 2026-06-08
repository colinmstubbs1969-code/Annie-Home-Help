import { useState } from 'react'
import { formatLong } from '../lib/dates'
import type {
  Person,
  PersonId,
  Produce,
  ShoppingItem,
  ShoppingWeek,
} from '../lib/types'

export function ShoppingListView({
  weekStart,
  produce,
  items,
  shoppingWeek,
  peopleById,
  onSetItem,
  onAddCustom,
  onConfirm,
}: {
  weekStart: string
  produce: Produce[]
  items: ShoppingItem[]
  shoppingWeek: ShoppingWeek | null
  peopleById: Record<PersonId, Person>
  onSetItem: (name: string, quantity: number) => void
  onAddCustom: (name: string, quantity: number) => void
  onConfirm: () => void
}) {
  const [custom, setCustom] = useState('')

  const confirmed = shoppingWeek?.status === 'confirmed'
  const qtyByName = new Map(items.map((i) => [i.name, i.quantity]))
  const onList = [...items].sort((a, b) => a.name.localeCompare(b.name))
  const available = produce.filter((p) => !qtyByName.has(p.name))

  function addCustom() {
    const name = custom.trim()
    if (!name) return
    onAddCustom(name, 1)
    setCustom('')
  }

  /* ---------- Confirmed: handwritten notepad ---------- */
  if (confirmed) {
    const by = shoppingWeek?.confirmed_by ? peopleById[shoppingWeek.confirmed_by]?.name : null
    const on = shoppingWeek?.confirmed_at ? formatLong(shoppingWeek.confirmed_at.slice(0, 10)) : null
    return (
      <div className="shopping">
        <h2 className="section-title">Shopping list — week of {formatLong(weekStart)}</h2>
        <div className="notepad">
          <div className="notepad-title">Annie's Shopping 🛒</div>
          {onList.length === 0 ? (
            <div className="notepad-line">(nothing on the list)</div>
          ) : (
            onList.map((i) => (
              <div key={i.id} className="notepad-line">
                {i.name} — {i.quantity}
              </div>
            ))
          )}
          <div className="notepad-foot">
            ✓ Confirmed{by ? ` by ${by}` : ''}
            {on ? `, ${on}` : ''}
          </div>
        </div>
        <p className="hint">This list is locked. A fresh list starts on Monday.</p>
      </div>
    )
  }

  /* ---------- Building ---------- */
  return (
    <div className="shopping">
      <h2 className="section-title">Shopping list — week of {formatLong(weekStart)}</h2>
      <p className="view-intro">
        Build the list through the week. Anyone can confirm it when it's ready for the weekend shop.
      </p>

      <h3 className="shopping-head">On the list ({onList.length})</h3>
      {onList.length === 0 && <p className="hint">Nothing added yet — add from below.</p>}
      <div className="shop-list">
        {onList.map((i) => (
          <div key={i.id} className="shop-row on">
            <span className="shop-name">{i.name}</span>
            <div className="stepper">
              <button
                className="step-btn"
                aria-label="Less"
                onClick={() => onSetItem(i.name, Math.max(1, i.quantity - 1))}
              >
                −
              </button>
              <span className="step-qty">{i.quantity}</span>
              <button
                className="step-btn"
                aria-label="More"
                onClick={() => onSetItem(i.name, i.quantity + 1)}
              >
                +
              </button>
            </div>
            <button
              className="shop-remove"
              aria-label="Remove"
              onClick={() => onSetItem(i.name, 0)}
            >
              ✕
            </button>
          </div>
        ))}
      </div>

      <h3 className="shopping-head">Add produce</h3>
      <div className="shop-list">
        {available.map((p) => (
          <button
            key={p.id}
            className="shop-row add"
            onClick={() => onSetItem(p.name, p.default_qty)}
          >
            <span className="shop-name">{p.name}</span>
            <span className="shop-add">
              + Add{p.default_qty > 1 ? ` (${p.default_qty})` : ''}
            </span>
          </button>
        ))}
      </div>

      <h3 className="shopping-head">Add your own</h3>
      <div className="custom-add">
        <input
          type="text"
          value={custom}
          placeholder="e.g. Marmalade"
          onChange={(e) => setCustom(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && addCustom()}
        />
        <button className="btn primary" disabled={!custom.trim()} onClick={addCustom}>
          Add
        </button>
      </div>
      <p className="hint">New items are saved to the produce list for next time.</p>

      <button
        className="btn primary block confirm-shop"
        disabled={onList.length === 0}
        onClick={onConfirm}
      >
        Confirm shopping list
      </button>
    </div>
  )
}
