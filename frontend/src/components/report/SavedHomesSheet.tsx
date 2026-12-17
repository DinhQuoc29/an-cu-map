import { useState, type FormEvent } from 'react'
import SheetHandle from '@/components/common/SheetHandle'
import useSheetFocus from '@/hooks/useSheetFocus'
import type { HomeStatus, SavedHome } from '@/hooks/useSavedHomes'
import { vi } from '@/lib/i18n'
import HomeIcon from './HomeIcon'
import SavedHomeCard from './SavedHomeCard'

interface Props {
  homes: SavedHome[]
  comparison: SavedHome[]
  hasStorageError: boolean
  onSave: (home: SavedHome) => boolean
  onDelete: (id: string) => void
  onView: (home: SavedHome) => void
  onToggleCompare: (home: SavedHome) => void
  onClearComparison: () => void
  onCompare: () => void
  onClose: () => void
}

const labels = vi.homes
const fieldClass = 'mt-1.5 block min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-base font-normal text-slate-900 placeholder:text-slate-400 focus:border-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-100'
const statuses = Object.keys(labels.statuses) as HomeStatus[]

function HomeEditor({ home, onSave }: { home: SavedHome; onSave: (home: SavedHome) => void }) {
  const coords = vi.report.coords(home.lat, home.lng)
  const [status, setStatus] = useState(home.status)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const read = (key: string) => {
      const value = form.get(key)
      return typeof value === 'string' ? value.trim() : ''
    }
    onSave({ ...home, label: read('label') || coords, price: read('price'), notes: read('notes'), status })
  }

  return (
    <form id="saved-home-editor" onSubmit={submit} className="space-y-5 text-sm font-semibold text-slate-700">
      <label className="block">
        {labels.name}
        <input name="label" autoFocus className={fieldClass} maxLength={160}
          defaultValue={home.label === coords ? '' : home.label} placeholder={coords} />
      </label>
      <label className="block">
        {labels.price}
        <input name="price" className={fieldClass} maxLength={80} defaultValue={home.price} placeholder={labels.priceExample} />
      </label>
      <fieldset className="min-w-0">
        <legend>{labels.status}</legend>
        <div className="mt-2 grid grid-cols-[1.3fr_1fr_0.9fr] gap-1.5">
          {statuses.map(value => (
            <label key={value} className="home-status-option" data-status={status === value ? value : undefined}>
              <input type="radio" className="sr-only" name="status" value={value} checked={status === value}
                onChange={() => setStatus(value)} />
              {status === value && <HomeIcon name="check" className="size-3.5 shrink-0" />}
              {labels.statuses[value]}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="block">
        {labels.notes}
        <textarea name="notes" className={fieldClass} rows={4} maxLength={1000} defaultValue={home.notes} />
      </label>
    </form>
  )
}

export default function SavedHomesSheet({
  homes, comparison, hasStorageError, onSave, onDelete, onView, onToggleCompare, onClearComparison, onCompare, onClose,
}: Props) {
  const [editingId, setEditingId] = useState<string | null>(null)
  const [expanded, setExpanded] = useState(homes.length > 1)
  const { dialogRef, focusTargetRef } = useSheetFocus<HTMLButtonElement, HTMLElement>(true, false)
  const editing = homes.find(home => home.id === editingId)
  const count = comparison.length

  function finishEditing() {
    setEditingId(null)
    focusTargetRef.current?.focus()
  }

  return (
    <section
      ref={dialogRef}
      className={`bottom-sheet ${expanded ? 'bottom-sheet--expanded' : 'bottom-sheet--collapsed'}`}
      role="dialog"
      aria-labelledby="homes-sheet-title"
      tabIndex={-1}
      onKeyDown={event => {
        if (event.key === 'Escape') {
          event.stopPropagation()
          if (editing) finishEditing()
          else onClose()
        }
      }}
    >
      <div className="panel-heading">
        <SheetHandle expanded={expanded} onExpandedChange={setExpanded} controlsId="homes-sheet-content" />
        <div className="flex items-center gap-3 px-4 pb-3.5">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-50 text-primary-600">
            <HomeIcon name={editing ? 'edit' : 'bookmark'} className="size-[22px]" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h2 id="homes-sheet-title" className="text-lg font-bold leading-6 text-slate-900">{editing ? labels.edit : labels.title}</h2>
              {!editing && <span className="rounded-full bg-primary-50 px-2 py-0.5 text-xs font-bold text-primary-700">{homes.length}</span>}
            </div>
            <p className="mt-0.5 text-xs text-slate-500">{editing ? vi.report.coords(editing.lat, editing.lng) : labels.storage}</p>
          </div>
          <button ref={focusTargetRef} type="button" className="panel-close" aria-label={vi.report.close} onClick={onClose}>
            <HomeIcon name="close" className="size-5" />
          </button>
        </div>
      </div>

      <div id="homes-sheet-content" className={`panel-body ${editing ? 'bg-white' : 'p-3 pb-6'}`}>
        {hasStorageError && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{labels.storageError}</p>}
        {editing ? (
          <HomeEditor key={editing.id} home={editing} onSave={home => {
            if (onSave(home)) finishEditing()
          }} />
        ) : (
          <>
            {!homes.length && !hasStorageError && (
              <div className="mx-auto flex min-h-full max-w-72 flex-col items-center justify-center px-3 py-4 text-center">
                <span className="grid size-14 place-items-center rounded-full bg-primary-100 text-primary-700">
                  <HomeIcon name="bookmark" className="size-7" />
                </span>
                <h3 className="mt-4 font-bold text-slate-900">{labels.empty}</h3>
                <p className="mt-1 text-sm text-slate-600">{labels.emptyHint}</p>
                <button type="button" className="panel-action panel-action--primary mt-5" onClick={onClose}>
                  <HomeIcon name="pin" />{labels.backToMap}
                </button>
              </div>
            )}
            {homes.length > 1 && (
              <p className="px-1 text-xs font-medium text-slate-600">{count === 3 ? labels.compareLimit : labels.selectHint}</p>
            )}
            {homes.map(home => {
              const checked = comparison.some(item => item.id === home.id)
              return (
                <SavedHomeCard key={home.id} home={home} checked={checked} disabled={!checked && count >= 3}
                  onToggle={() => onToggleCompare(home)} onView={() => onView(home)}
                  onEdit={() => { setEditingId(home.id); setExpanded(true) }}
                  onDelete={() => { onDelete(home.id); focusTargetRef.current?.focus() }} />
              )
            })}
          </>
        )}
      </div>

      {editing ? (
        <div className="panel-actions">
          <button type="button" className="panel-action text-sm" onClick={finishEditing}>{labels.cancel}</button>
          <button type="submit" form="saved-home-editor" className="panel-action panel-action--primary text-sm">{labels.save}</button>
        </div>
      ) : count > 0 && (
        <div className="panel-actions grid-cols-[1fr_auto] items-center">
          <div className="text-sm font-bold text-slate-800">
            <p aria-live="polite">{labels.selected(count)}</p>
            <button type="button" onClick={onClearComparison} className="min-h-7 text-xs font-medium text-primary-700 hover:underline">
              {labels.clear}
            </button>
          </div>
          <button type="button" className="panel-action panel-action--primary px-5 text-sm" onClick={onCompare}
            disabled={count < 2} aria-label={vi.compare.open(count)}>
            <HomeIcon name="compare" className="size-[18px]" />{labels.compare}
          </button>
        </div>
      )}
    </section>
  )
}
