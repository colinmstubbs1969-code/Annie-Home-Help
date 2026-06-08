import { formatLong } from '../lib/dates'

export function CoverRequestModal({
  date,
  onCancel,
  onConfirm,
}: {
  date: string
  onCancel: () => void
  onConfirm: () => void
}) {
  return (
    <div className="modal-backdrop" onClick={onCancel}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2>Request cover</h2>
        <p className="modal-sub">
          Ask the other carers if someone can cover your visit on{' '}
          <strong>{formatLong(date)}</strong>. The first person to accept will take that
          evening — just for this date, your normal days don't change.
        </p>
        <div className="modal-actions">
          <button className="btn ghost" onClick={onCancel}>
            Cancel
          </button>
          <button className="btn primary" onClick={onConfirm}>
            Ask for cover
          </button>
        </div>
      </div>
    </div>
  )
}
