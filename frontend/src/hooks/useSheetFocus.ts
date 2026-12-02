import { useEffect, useRef } from 'react'

/** Move keyboard focus into a sheet while it is open and restore it when the sheet closes. */
export default function useSheetFocus<T extends HTMLElement>(isOpen: boolean) {
  const focusTargetRef = useRef<T | null>(null)

  useEffect(() => {
    if (!isOpen) return

    const activeElement = document.activeElement
    const returnFocusTarget = activeElement instanceof HTMLElement ? activeElement : null
    focusTargetRef.current?.focus()

    return () => {
      if (returnFocusTarget?.isConnected) returnFocusTarget.focus()
    }
  }, [isOpen])

  return focusTargetRef
}
