import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { SavedHome } from '@/hooks/useSavedHomes'
import { vi } from '@/lib/i18n'
import HomeIcon from './HomeIcon'

const labels = vi.homes

function HomeNotes({ notes }: { notes: string }) {
  const text = useRef<HTMLParagraphElement>(null)
  const [expanded, setExpanded] = useState(false)
  const [overflow, setOverflow] = useState(false)

  useLayoutEffect(() => {
    const element = text.current
    if (!element || expanded) return
    const measure = () => setOverflow(element.scrollHeight > element.clientHeight)
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [notes, expanded])

  return (
    <div className="mx-4 mt-2 text-[13px] leading-5 text-slate-600 [overflow-wrap:anywhere]">
      <p ref={text} className={`whitespace-pre-wrap ${expanded ? '' : 'line-clamp-2'}`}>{notes}</p>
      {overflow && (
        <button type="button" className="min-h-9 font-semibold text-primary-700 hover:underline"
          aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
          {expanded ? labels.lessNotes : labels.moreNotes}
        </button>
      )}
    </div>
  )
}

interface Props {
  home: SavedHome
  checked: boolean
  disabled: boolean
  onToggle: () => void
  onView: () => void
  onEdit: () => void
  onDelete: () => void
}

export default function SavedHomeCard({ home, checked, disabled, onToggle, onView, onEdit, onDelete }: Props) {
  const [action, setAction] = useState<'options' | 'confirm' | null>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const popup = useRef<HTMLDivElement>(null)
  const title = home.label.trim() || vi.report.coords(home.lat, home.lng)

  function dismiss() {
    setAction(null)
    trigger.current?.focus()
  }

  useEffect(() => {
    if (!action) return
    popup.current?.querySelector('button')?.focus({ preventScroll: true })
    popup.current?.scrollIntoView({ block: 'nearest' })
    function outside(event: Event) {
      if (event.target instanceof Node && !trigger.current?.contains(event.target) && !popup.current?.contains(event.target)) {
        setAction(null)
      }
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('focusin', outside)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('focusin', outside)
    }
  }, [action])

  return (
    <article aria-label={title} className={`relative rounded-2xl border shadow-sm transition-colors ${checked
      ? 'border-primary-500 bg-primary-50/70 ring-1 ring-primary-500'
      : 'border-slate-200 bg-white'}`}
      onKeyDown={event => {
        if (action && event.key === 'Escape') {
          event.stopPropagation()
          dismiss()
        }
      }}
    >
      <div className="flex items-start px-1.5 pt-1.5">
        <label className={`grid size-11 shrink-0 place-items-center ${disabled ? 'cursor-not-allowed' : 'cursor-pointer'}`}>
          <input type="checkbox" aria-label={`${labels.compareLabel} – ${title}`} checked={checked}
            onChange={onToggle} disabled={disabled} title={disabled ? labels.compareLimit : labels.compareLabel}
            className="size-[18px] cursor-[inherit] accent-primary-600 disabled:opacity-40" />
        </label>
        <div className="min-w-0 flex-1 pt-2.5 [overflow-wrap:anywhere]">
          <h3 className="text-[15px] font-bold leading-6 text-slate-900">{title}</h3>
          {home.price.trim()
            ? <p className="mt-0.5 text-sm font-semibold text-primary-700">{home.price}</p>
            : <p className="mt-0.5 text-[13px] text-slate-500">{vi.compare.noPrice}</p>}
        </div>
        <button ref={trigger} type="button" aria-label={labels.actions(title)} aria-expanded={!!action}
          className="grid size-11 shrink-0 place-items-center rounded-xl text-slate-600 hover:bg-slate-100 aria-expanded:bg-slate-100"
          onClick={() => setAction(action ? null : 'options')}>
          <HomeIcon name="more" className="size-5" />
        </button>
        {action && (
          <div ref={popup} className="absolute right-2 top-11 z-10 max-w-[calc(100%-1rem)] scroll-my-3 rounded-xl border border-slate-200 bg-white p-1 text-[13px] font-medium shadow-lg">
            {action === 'options' ? (
              <>
                <button type="button" className="flex min-h-11 w-full items-center gap-2 rounded-lg px-3 text-slate-800 hover:bg-slate-50" onClick={onEdit}>
                  <HomeIcon name="edit" />{labels.edit}
                </button>
                <button type="button" className="flex min-h-11 w-full items-center gap-2 rounded-lg px-3 text-rose-700 hover:bg-rose-50"
                  onClick={() => setAction('confirm')}>
                  <HomeIcon name="trash" />{labels.remove}
                </button>
              </>
            ) : (
              <div className="p-2">
                <p role="alert" className="font-semibold text-slate-900">{labels.confirmRemove}</p>
                <div className="mt-3 flex justify-end gap-2">
                  <button type="button" onClick={dismiss} className="panel-action">{labels.cancel}</button>
                  <button type="button" onClick={onDelete} aria-label={`${labels.remove} ${title}`}
                    className="min-h-11 rounded-xl bg-rose-600 px-4 font-semibold text-white hover:bg-rose-700">{labels.remove}</button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
      {home.notes && <HomeNotes notes={home.notes} />}
      <div className="mx-4 mt-2.5 flex flex-wrap items-center justify-between gap-x-2 border-t border-slate-200/80 py-1">
        <span className="home-status" data-status={home.status}>{labels.statuses[home.status]}</span>
        <button type="button" onClick={onView} className="flex min-h-11 items-center gap-1.5 text-[13px] font-semibold text-primary-700 hover:underline">
          <HomeIcon name="pin" />{labels.report}
        </button>
      </div>
    </article>
  )
}
