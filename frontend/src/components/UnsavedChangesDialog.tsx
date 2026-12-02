import { useEffect, useRef } from 'react'

interface Props {
  open: boolean
  title?: string
  message?: string
  keepEditingLabel?: string
  exitLabel?: string
  onKeepEditing: () => void
  onExit: () => void
}

export default function UnsavedChangesDialog({
  open,
  title = 'Unsaved Changes',
  message = 'You have unsaved changes in this property form. Do you want to keep editing or exit?',
  keepEditingLabel = 'Keep Editing',
  exitLabel = 'Exit',
  onKeepEditing,
  onExit,
}: Props) {
  const keepBtnRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (open) {
      keepBtnRef.current?.focus()
      const onKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') onKeepEditing()
      }
      window.addEventListener('keydown', onKeyDown)
      return () => window.removeEventListener('keydown', onKeyDown)
    }
  }, [open, onKeepEditing])

  if (!open) return null

  return (
    <div
      className="unsaved-modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="unsaved-dialog-title"
      onClick={onKeepEditing}
    >
      <div className="unsaved-modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="unsaved-modal-icon">⚠️</div>
        <h3 id="unsaved-dialog-title" className="unsaved-modal-title">{title}</h3>
        <p className="unsaved-modal-desc">{message}</p>
        <div className="unsaved-modal-actions">
          <button
            ref={keepBtnRef}
            type="button"
            className="unsaved-btn-keep"
            onClick={onKeepEditing}
          >
            {keepEditingLabel}
          </button>
          <button
            type="button"
            className="unsaved-btn-exit"
            onClick={onExit}
          >
            {exitLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
