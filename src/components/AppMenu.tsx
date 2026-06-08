export type View = 'week' | 'outlook' | 'calendar' | 'shopping'

const ITEMS: { key: View; label: string; icon: string; desc: string }[] = [
  { key: 'week', label: 'This week', icon: '📋', desc: 'The current week at a glance' },
  { key: 'outlook', label: '3-month outlook', icon: '🗓️', desc: 'Look ahead and plan swaps' },
  { key: 'calendar', label: 'Calendar', icon: '📅', desc: 'Month view + appointments' },
  { key: 'shopping', label: 'Shopping list', icon: '🛒', desc: "Build Annie's weekly shop" },
]

export function AppMenu({
  current,
  onSelect,
  onClose,
}: {
  current: View
  onSelect: (view: View) => void
  onClose: () => void
}) {
  return (
    <div className="modal-backdrop left" onClick={onClose}>
      <div className="menu-sheet" onClick={(e) => e.stopPropagation()}>
        <h2 className="menu-title">Views</h2>
        {ITEMS.map((it) => (
          <button
            key={it.key}
            className={`menu-item${it.key === current ? ' current' : ''}`}
            onClick={() => onSelect(it.key)}
          >
            <span className="menu-icon">{it.icon}</span>
            <span className="menu-text">
              <strong>{it.label}</strong>
              <small>{it.desc}</small>
            </span>
            {it.key === current && <span className="check">✓</span>}
          </button>
        ))}
      </div>
    </div>
  )
}
