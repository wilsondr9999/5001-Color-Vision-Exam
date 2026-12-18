// Shows the full license text in a modal.
//
// mode "accept": shown on first visit. It cannot be dismissed (Escape is blocked), and
// "I Accept" is enabled only once the text has been scrolled to the end.
// mode "view": opened from the About box; a plain Close button.

import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { LICENSE_NAME, LICENSE_TEXT } from '../license'

interface Props {
  open: boolean
  mode: 'accept' | 'view'
  onDone: () => void
}

export function LicenseDialog({ open, mode, onDone }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const textRef = useRef<HTMLDivElement>(null)
  const [atEnd, setAtEnd] = useState(false)
  const titleId = useId()

  const checkScroll = useCallback(() => {
    const el = textRef.current
    if (el && el.scrollTop + el.clientHeight >= el.scrollHeight - 4) setAtEnd(true)
  }, [])

  useEffect(() => {
    const d = dialogRef.current
    if (!d) return
    if (open && !d.open) {
      d.showModal()
      textRef.current?.scrollTo(0, 0)
      textRef.current?.focus()
      // On a very tall window the whole text may already be visible.
      checkScroll()
    }
    if (!open && d.open) d.close()
  }, [open, checkScroll])

  useEffect(() => {
    if (!open) return
    window.addEventListener('resize', checkScroll)
    return () => window.removeEventListener('resize', checkScroll)
  }, [open, checkScroll])

  const accepting = mode === 'accept'

  return (
    <dialog
      ref={dialogRef}
      className="dialog license-dialog"
      aria-labelledby={titleId}
      onKeyDown={(e) => {
        if (accepting && e.key === 'Escape') e.preventDefault()
      }}
      onCancel={(e) => {
        // Escape: blocked while acceptance is required, otherwise just closes.
        if (accepting) e.preventDefault()
        else onDone()
      }}
      onClose={(e) => {
        // Browsers may still close a modal on Escape (Chrome does when the page has had
        // no user interaction yet). If acceptance is still required, reopen it.
        if (accepting && open) e.currentTarget.showModal()
      }}
    >
      <h2 id={titleId}>{accepting ? 'License Agreement' : 'License'}</h2>
      {accepting && (
        <p className="license-intro">
          The Color Vision Exam is licensed under the {LICENSE_NAME}. Please read the license, scroll to the end, and
          click "I Accept" to continue.
        </p>
      )}
      <div ref={textRef} className="license-text" tabIndex={0} onScroll={checkScroll} aria-label="License text">
        {LICENSE_TEXT}
      </div>
      <div className="dialog-actions">
        {accepting && !atEnd && <span className="license-hint">Scroll to the end of the license to continue.</span>}
        <button className={accepting ? 'primary' : undefined} onClick={onDone} disabled={accepting && !atEnd}>
          {accepting ? 'I Accept' : 'Close'}
        </button>
      </div>
    </dialog>
  )
}
