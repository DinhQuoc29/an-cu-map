import { useState } from 'react'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import SheetHandle from '@/components/common/SheetHandle'
import useSheetFocus from '@/hooks/useSheetFocus'

function FocusTrapHarness() {
  const [open, setOpen] = useState(false)
  const { dialogRef, focusTargetRef } = useSheetFocus<HTMLButtonElement>(open)

  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>Mở sheet</button>
      {open && (
        <div ref={dialogRef} role="dialog" aria-modal="true">
          <button ref={focusTargetRef} type="button" onClick={() => setOpen(false)}>Đóng sheet</button>
          <button type="button">Thao tác cuối</button>
        </div>
      )}
    </>
  )
}

describe('sheet interactions', () => {
  it('traps Tab and Shift+Tab in the sheet and restores focus on close', async () => {
    render(<FocusTrapHarness />)
    const openButton = screen.getByRole('button', { name: 'Mở sheet' })
    openButton.focus()
    fireEvent.click(openButton)

    const closeButton = screen.getByRole('button', { name: 'Đóng sheet' })
    const lastButton = screen.getByRole('button', { name: 'Thao tác cuối' })
    expect(closeButton).toHaveFocus()

    fireEvent.keyDown(closeButton, { key: 'Tab', shiftKey: true })
    expect(lastButton).toHaveFocus()
    fireEvent.keyDown(lastButton, { key: 'Tab' })
    expect(closeButton).toHaveFocus()

    fireEvent.click(closeButton)
    await waitFor(() => expect(openButton).toHaveFocus())
  })

  it('can expand and collapse the sheet handle with button and arrow keys', () => {
    const onExpandedChange = vi.fn()
    const { rerender } = render(
      <SheetHandle expanded onExpandedChange={onExpandedChange} controlsId="sheet-content" />,
    )

    const collapseButton = screen.getByRole('button', { name: 'Thu gọn bảng thông tin' })
    fireEvent.click(collapseButton)
    expect(onExpandedChange).toHaveBeenLastCalledWith(false)

    rerender(<SheetHandle expanded={false} onExpandedChange={onExpandedChange} controlsId="sheet-content" />)
    const expandButton = screen.getByRole('button', { name: 'Mở rộng bảng thông tin' })
    fireEvent.keyDown(expandButton, { key: 'ArrowUp' })
    expect(onExpandedChange).toHaveBeenLastCalledWith(true)
  })

  it('expands the sheet after an upward pointer drag', () => {
    const onExpandedChange = vi.fn()
    render(<SheetHandle expanded={false} onExpandedChange={onExpandedChange} controlsId="sheet-content" />)
    const handle = screen.getByRole('button', { name: 'Mở rộng bảng thông tin' })
    Object.defineProperty(handle, 'setPointerCapture', { configurable: true, value: vi.fn() })

    const dispatchPointer = (type: 'pointerdown' | 'pointerup', clientY: number) => {
      const event = new Event(type, { bubbles: true })
      Object.defineProperties(event, {
        isPrimary: { value: true },
        pointerId: { value: 1 },
        clientY: { value: clientY },
      })
      fireEvent(handle, event)
    }

    dispatchPointer('pointerdown', 100)
    dispatchPointer('pointerup', 40)
    expect(onExpandedChange).toHaveBeenCalledWith(true)
  })
})
