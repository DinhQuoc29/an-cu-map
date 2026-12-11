import { useState, type FormEvent } from 'react'
import SheetHandle from '@/components/common/SheetHandle'
import useSheetFocus from '@/hooks/useSheetFocus'
import type { HomeStatus, SavedHome } from '@/hooks/useSavedHomes'
import { vi } from '@/lib/i18n'
import type { SavedLocation } from './CompareSheet'

interface Props {
  homes: SavedHome[]
  initialLocation: SavedLocation | null
  comparison: SavedLocation[]
  hasStorageError: boolean
  onSave: (home: SavedHome) => boolean
  onDelete: (id: string) => void
  onView: (home: SavedHome) => void
  onToggleCompare: (home: SavedHome) => void
  onCompare: () => void
  onClose: () => void
}

const labels = vi.homes
const fieldClass = 'mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900'
const statusClass: Record<HomeStatus, string> = {
  considering: 'bg-amber-50 text-amber-800 ring-amber-200',
  visited: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  excluded: 'bg-slate-100 text-slate-600 ring-slate-200',
}

function readText(form: FormData, name: string) {
  const value = form.get(name)
  return typeof value === 'string' ? value.trim() : ''
}

export default function SavedHomesSheet({
  homes, initialLocation, comparison, hasStorageError, onSave, onDelete, onView, onToggleCompare, onCompare, onClose,
}: Props) {
  const [editing, setEditing] = useState(initialLocation)
  const [expanded, setExpanded] = useState(!!initialLocation)
  const { dialogRef, focusTargetRef } = useSheetFocus<HTMLButtonElement>(true, false)
  const existing = homes.find(home => home.id === editing?.id)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!editing) return
    const form = new FormData(event.currentTarget)
    const home: SavedHome = {
      ...editing,
      label: readText(form, 'label') || vi.report.coords(editing.lat, editing.lng),
      price: readText(form, 'price'),
      notes: readText(form, 'notes'),
      status: form.get('status') as HomeStatus,
    }
    if (onSave(home)) {
      setEditing(null)
      focusTargetRef.current?.focus()
    }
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
          if (editing) {
            setEditing(null)
            focusTargetRef.current?.focus()
          } else {
            onClose()
          }
        }
      }}
    >
      <div className="panel-heading">
        <SheetHandle expanded={expanded} onExpandedChange={setExpanded} controlsId="homes-sheet-content" />
        <div className="flex items-start justify-between gap-2 px-4 pb-3">
          <div>
            <h2 id="homes-sheet-title" className="text-base font-bold text-slate-900">{labels.title}</h2>
            <p className="text-xs text-slate-500">{labels.storage}</p>
          </div>
          <button ref={focusTargetRef} type="button" className="panel-close" onClick={onClose}>{vi.report.close}</button>
        </div>
      </div>
      <div id="homes-sheet-content" className="panel-body">
        {hasStorageError && <p role="alert" className="text-sm text-red-700">{labels.storageError}</p>}
        {editing ? (
          <form key={editing.id} onSubmit={submit} className="report-card space-y-3 text-sm font-medium text-slate-700">
            <p className="font-mono text-xs font-normal text-slate-500">{vi.report.coords(editing.lat, editing.lng)}</p>
            <label className="block">
              {labels.name}
              <input name="label" className={fieldClass} maxLength={160}
                defaultValue={(existing?.label ?? editing.label ?? vi.report.coords(editing.lat, editing.lng)).slice(0, 160)} />
            </label>
            <label className="block">
              {labels.price}
              <input name="price" className={fieldClass} maxLength={80} defaultValue={existing?.price} placeholder={labels.priceExample} />
            </label>
            <label className="block">
              {labels.status}
              <select name="status" className={fieldClass} defaultValue={existing?.status ?? 'considering'}>
                {Object.entries(labels.statuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
            <label className="block">
              {labels.notes}
              <textarea name="notes" className={fieldClass} rows={3} maxLength={1000} defaultValue={existing?.notes} />
            </label>
            <div className="flex gap-2">
              <button type="submit" className="panel-action panel-action--primary">{labels.save}</button>
              <button type="button" className="panel-action" onClick={() => {
                setEditing(null)
                focusTargetRef.current?.focus()
              }}>{labels.cancel}</button>
            </div>
          </form>
        ) : (
          <>
            {homes.length === 0 && !hasStorageError && <p className="text-sm text-slate-600">{labels.empty}</p>}
            {comparison.length >= 3 && <p className="text-xs text-slate-600">{labels.compareLimit}</p>}
            {homes.map(home => {
              const inComparison = comparison.some(location => location.id === home.id)
              const coords = vi.report.coords(home.lat, home.lng)
              return (
                <article key={home.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                  <div className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="break-words text-sm font-semibold leading-5 text-slate-900">{home.label}</h3>
                        {home.label !== coords && <p className="mt-1 font-mono text-xs text-slate-500">{coords}</p>}
                      </div>
                      <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset ${statusClass[home.status]}`}>
                        {labels.statuses[home.status]}
                      </span>
                    </div>

                    {(home.price || home.notes) && (
                      <div className="space-y-1.5 rounded-xl bg-slate-50 px-3 py-2.5 text-xs leading-relaxed text-slate-600">
                        {home.price && <p className="break-words"><span className="font-semibold text-slate-700">{labels.price}:</span> {home.price}</p>}
                        {home.notes && <p className="whitespace-pre-wrap break-words"><span className="font-semibold text-slate-700">{labels.notes}:</span> {home.notes}</p>}
                      </div>
                    )}

                    <div className="flex flex-wrap gap-2">
                      <button type="button" className="panel-action panel-action--primary" onClick={() => onView(home)}>{labels.report}</button>
                      <button type="button" className="panel-action" onClick={() => {
                        setEditing(home)
                        setExpanded(true)
                        focusTargetRef.current?.focus()
                      }}>{labels.edit}</button>
                      <button type="button" className="panel-action border-rose-200 text-rose-700 hover:bg-rose-50" aria-label={`${labels.remove} ${home.label}`}
                        onClick={() => onDelete(home.id)}>{labels.remove}</button>
                    </div>
                  </div>

                  <label className={`flex min-h-11 cursor-pointer items-center gap-2.5 border-t px-4 text-xs font-medium transition-colors ${
                    inComparison ? 'border-primary-100 bg-primary-50/70 text-primary-800' : 'border-slate-100 bg-slate-50/80 text-slate-600 hover:bg-slate-100'
                  }`}>
                    <input type="checkbox" className="h-4 w-4 accent-primary-600" checked={inComparison} disabled={!inComparison && comparison.length >= 3}
                      onChange={() => onToggleCompare(home)} />
                    {labels.compareLabel}
                  </label>
                </article>
              )
            })}
          </>
        )}
      </div>
      {!editing && comparison.length >= 2 && (
        <div className="panel-actions">
          <button type="button" className="panel-action panel-action--primary col-span-2" onClick={onCompare}>
            {vi.compare.open(comparison.length)}
          </button>
        </div>
      )}
    </section>
  )
}
