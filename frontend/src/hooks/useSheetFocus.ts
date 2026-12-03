import { useEffect, useRef } from 'react'

/** Keep keyboard focus inside an open sheet and restore it when the sheet closes. */
export default function useSheetFocus<T extends HTMLElement, D extends HTMLElement = HTMLDivElement>(isOpen: boolean, trapFocus = true) {
  const dialogRef = useRef<D | null>(null)
  const focusTargetRef = useRef<T | null>(null)

  useEffect(() => {
    if (!isOpen) return

    const activeElement = document.activeElement
    const returnFocusTarget = activeElement instanceof HTMLElement ? activeElement : null
    focusTargetRef.current?.focus()

    function handleKeyDown(event: KeyboardEvent) {
      if (!trapFocus || event.key !== 'Tab') return

      const dialog = dialogRef.current
      if (!dialog) return

      const focusable = Array.from(dialog.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])',
      )).filter(element => {
        const closedDetails = element.closest('details:not([open])')
        const isClosedDetailContent = closedDetails && !element.closest('summary')
        return element.tabIndex >= 0
          && !element.closest('[hidden], [inert], [aria-hidden="true"]')
          && !isClosedDetailContent
      })

      if (focusable.length === 0) {
        event.preventDefault()
        dialog.focus()
        return
      }

      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      const active = document.activeElement
      if (!first || !last) return

      if (event.shiftKey && (active === first || !dialog.contains(active))) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && (active === last || !dialog.contains(active))) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      if (returnFocusTarget?.isConnected) returnFocusTarget.focus()
    }
  }, [isOpen, trapFocus])

  return { dialogRef, focusTargetRef }
}
