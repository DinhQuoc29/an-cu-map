import { rentalLabels as t } from '@/lib/rentalLabels'
import { useState } from 'react'
import { kinds, photoUrl, price, roles, type Rental } from '@/api/rentals'
import HomeIcon from '../report/HomeIcon'

export function RentalCard({ item, onOpen }: { item: Rental; onOpen: () => void }) {
  const cover = item.photos[0]
  return (
    <button className="flex w-full items-center gap-3 rounded-2xl border border-slate-200 bg-white p-2.5 text-left shadow-sm hover:border-primary-400"
      onClick={onOpen}>
      {cover ? <img className="size-24 rounded-xl object-cover" src={photoUrl(cover)} loading="lazy" alt="" /> :
        <span className="grid size-20 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-blue-50 to-blue-100 text-primary-600">
          <HomeIcon name="house" className="size-8" />
        </span>}
      <span className="min-w-0 flex-1 space-y-1 text-xs leading-5 text-slate-500">
        <span className="block">
          {kinds[item.kind]} · {item.area} m²
        </span>
        <span className="line-clamp-2 text-sm font-bold text-slate-900 [overflow-wrap:anywhere]">{item.title}</span>
        <span className="block font-semibold text-primary-700">{item.available ? price(item.rent) : t.rented}</span>
        <span className="block truncate">{item.address}</span>
      </span>
    </button>
  )
}

interface DetailProps {
  item: Rental
  mine: boolean
  saved: boolean
  busy: boolean
  onEdit: () => void
  onReport: () => void
  onSave: () => void
  onToggle: () => void
  onDelete: () => void
}

export function RentalDetail({ item, mine, saved, busy, onEdit, onReport, onSave, onToggle, onDelete }: DetailProps) {
  const [confirm, setConfirm] = useState(false)
  const [cover, setCover] = useState(item.photos[0])
  const canCall = !item.phone.startsWith('000')
  return (
    <article className="space-y-3 text-sm text-slate-700 [overflow-wrap:anywhere]">
      {cover && (
        <div>
          <img src={photoUrl(cover)} alt={item.title} className="h-52 w-full rounded-2xl bg-slate-100 object-contain" />
          {item.photos.length > 1 && (
            <div className="mt-2 flex gap-2">
              {item.photos.map((id, index) => (
                <button key={id} onClick={() => setCover(id)} aria-pressed={cover === id} aria-label={t.viewPhoto(index + 1)}
                  className="size-12 overflow-hidden rounded-lg aria-pressed:ring-2 aria-pressed:ring-primary-500">
                  <img src={photoUrl(id)} alt="" className="size-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
      <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-4">
        <p className="text-xs">{kinds[item.kind]} · {item.area} m² · {item.available ? t.vacant : t.rented}</p>
        <h3 className="text-lg font-bold text-slate-900">{item.title}</h3>
        <p className="text-base font-bold text-primary-700">{price(item.rent)}</p>
        <p>{item.address}</p>
        <p className="whitespace-pre-line">{item.description || t.noDescription}</p>
      </div>
      <div className="rounded-2xl border border-slate-200 bg-white p-4">
        <p className="font-bold">{item.displayName} · {roles[item.role]}</p>
        <p className="mt-1 text-xs text-slate-500">{t.source} {new Date(item.updatedAt).toLocaleDateString('vi-VN')}</p>
        <a className={`panel-action mt-3 w-full text-sm ${canCall ? 'panel-action--primary' : 'bg-slate-100 text-slate-600'}`}
          href={canCall ? `tel:${item.phone}` : undefined} aria-disabled={!canCall}>
          {t.contact} {item.phone}
        </a>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <button className="panel-action" onClick={onReport}>{t.report}</button>
        <button className="panel-action text-primary-700" disabled={saved} onClick={onSave}>
          <HomeIcon name={saved ? 'check' : 'bookmark'} />{saved ? t.saved : t.save}
        </button>
      </div>
      {mine && <fieldset disabled={busy} className="space-y-2 rounded-2xl border border-slate-200 bg-white p-3">
        <div className="grid grid-cols-2 gap-2">
          <button className="panel-action" onClick={onEdit}>{t.edit}</button>
          <button className="panel-action" onClick={onToggle}>{item.available ? t.rented : t.relist}</button>
        </div>
        {confirm ? (
          <div className="space-y-2">
            <p role="alert">{t.deletePrompt}</p>
            <button className="panel-action mr-2" onClick={() => setConfirm(false)}>{t.cancel}</button>
            <button className="panel-action text-rose-700" onClick={onDelete}>{t.confirmDelete}</button>
          </div>
        ) : <button className="min-h-10 w-full text-rose-700" onClick={() => setConfirm(true)}>{t.delete}</button>}
      </fieldset>}
    </article>
  )
}
