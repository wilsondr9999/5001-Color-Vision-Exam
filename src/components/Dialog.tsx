// A modal built on the native <dialog> element (stands in for the WinForms dialogs
// and MsgBox calls). Escape closes it through onClose.

import { type ReactNode, useEffect, useId, useRef } from 'react'

interface Props {
  title: string
  open: boolean
  onClose: () => void
  children: ReactNode
  closeLabel?: string
  className?: string
  /** Extra buttons shown before the close button. */
  actions?: ReactNode
}

export function Dialog({ title, open, onClose, children, closeLabel = 'OK', className, actions }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])

  return (
    <dialog ref={ref} className={`dialog ${className ?? ''}`} onClose={onClose} aria-labelledby={titleId}>
      <h2 id={titleId}>{title}</h2>
      <div className="dialog-body">{children}</div>
      <form method="dialog" className="dialog-actions">
        {actions}
        <button className="primary" autoFocus>
          {closeLabel}
        </button>
      </form>
    </dialog>
  )
}
