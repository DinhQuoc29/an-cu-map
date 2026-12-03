import { useRef } from 'react'
import { vi } from '@/lib/i18n'

interface SheetHandleProps {
  expanded: boolean
  onExpandedChange: (expanded: boolean) => void
  controlsId: string
}

/** Keyboard and touch target for expanding or collapsing a bottom sheet. */
export default function SheetHandle({ expanded, onExpandedChange, controlsId }: SheetHandleProps) {
  const startY = useRef<number | null>(null)
  const suppressClick = useRef(false)

  return (
    <button
      type="button"
      className="sheet-handle-button"
      aria-label={expanded ? vi.sheet.collapse : vi.sheet.expand}
      aria-expanded={expanded}
      aria-controls={controlsId}
      onClick={() => {
        if (suppressClick.current) {
          suppressClick.current = false
          return
        }
        onExpandedChange(!expanded)
      }}
      onPointerDown={event => {
        if (!event.isPrimary) return
        startY.current = event.clientY
        event.currentTarget.setPointerCapture(event.pointerId)
      }}
      onPointerUp={event => {
        if (startY.current === null) return
        const deltaY = event.clientY - startY.current
        startY.current = null
        if (Math.abs(deltaY) < 8) return
        suppressClick.current = true
        window.setTimeout(() => { suppressClick.current = false }, 0)
        if (Math.abs(deltaY) >= 32) onExpandedChange(deltaY < 0)
      }}
      onPointerCancel={() => { startY.current = null; suppressClick.current = false }}
      onKeyDown={event => {
        if (event.key === 'ArrowUp') {
          event.preventDefault()
          onExpandedChange(true)
        } else if (event.key === 'ArrowDown') {
          event.preventDefault()
          onExpandedChange(false)
        }
      }}
    >
      <span className="sheet-handle" aria-hidden="true" />
      <span className="sr-only">{expanded ? vi.sheet.collapseHint : vi.sheet.expandHint}</span>
    </button>
  )
}
