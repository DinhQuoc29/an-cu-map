import { rentalLabels as t } from '@/lib/rentalLabels'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { kinds, message, photoUrl, rentalApi, type Rental } from '@/api/rentals'
import { isInsideHanoi, type LatLng } from '@/lib/geo'
import HomeIcon from '../report/HomeIcon'

async function resize(file: File) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 15 * 1024 * 1024) {
    throw new Error(t.photoFormats)
  }
  const bitmap = await createImageBitmap(file)
  const ratio = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(bitmap.width * ratio))
  canvas.height = Math.max(1, Math.round(bitmap.height * ratio))
  const context = canvas.getContext('2d')
  if (!context) throw new Error(t.unsupported)
  context.fillStyle = 'white'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(blob => blob && blob.size <= 3 * 1024 * 1024 ? resolve(blob) : reject(new Error(t.smaller)), 'image/jpeg', 0.85)
  })
}

function Preview({ photo }: { photo: number | Blob }) {
  const image = useRef<HTMLImageElement>(null)
  useEffect(() => {
    const url = typeof photo === 'number' ? photoUrl(photo) : URL.createObjectURL(photo)
    if (image.current) image.current.src = url
    return () => { if (typeof photo !== 'number') URL.revokeObjectURL(url) }
  }, [photo])
  return <img ref={image} alt={t.preview} className="aspect-square w-full rounded-xl object-cover" />
}

interface Props {
  listing?: Rental
  point: LatLng | null
  onPick: () => void
  onSaved: () => void
  onCancel: () => void
}

export default function RentalForm({ listing, point, onPick, onSaved, onCancel }: Props) {
  const [photos, setPhotos] = useState<(Blob | number)[]>(listing?.photos ?? [])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function add(files: File[]) {
    setError('')
    if (files.length + photos.length > 5) {
      setError(t.maxPhotos)
      return
    }
    setBusy(true)
    try {
      const next = [...photos]
      for (const file of files) next.push(await resize(file))
      setPhotos(next)
    } catch (e) {
      setError(e instanceof DOMException ? t.invalidPhoto : message(e))
    } finally {
      setBusy(false)
    }
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!point || !isInsideHanoi(point)) {
      setError(t.pickRequired)
      return
    }
    const data = new FormData(event.currentTarget)
    const payload = new FormData()
    payload.append('data', new Blob([JSON.stringify({
      ...Object.fromEntries(data), lat: point.lat, lng: point.lng,
      rent: Number(data.get('rent')), area: Number(data.get('area')),
      keepPhotos: photos.filter(photo => typeof photo === 'number'),
    })], { type: 'application/json' }))
    for (const photo of photos) if (photo instanceof Blob) payload.append('photos', photo, 'photo.jpg')
    setBusy(true)
    setError('')
    try {
      await rentalApi(listing ? `/${listing.id}` : '', 'POST', payload)
      onSaved()
    } catch (e) {
      setError(message(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <div id="rental-body" className="panel-body">
        <form id="rental-editor" className="rental-form" onSubmit={event => { void save(event) }}>
          <label>{t.title}
            <input required name="title" pattern=".*\S.*" maxLength={120} defaultValue={listing?.title} placeholder={t.titleHint} />
          </label>
          <label>{t.kind}
            <select name="kind" defaultValue={listing?.kind}>
              {Object.entries(kinds).map(([key, label]) => <option value={key} key={key}>{label}</option>)}
            </select>
          </label>
          <div className="grid grid-cols-[1.4fr_1fr] gap-3">
            <label>{t.rent}
              <input type="number" required min="1" max="99999999999" inputMode="numeric" name="rent" defaultValue={listing?.rent} placeholder="4500000" />
            </label>
            <label>{t.area}
              <input type="number" required min="0.01" max="999999.99" step="0.01" name="area" defaultValue={listing?.area} placeholder="30" />
            </label>
          </div>
          <label>{t.address}
            <input required name="address" pattern=".*\S.*" maxLength={240} defaultValue={listing?.address} placeholder={t.addressHint} />
          </label>
          <button type="button" onClick={onPick} className="panel-action w-full border-primary-200 bg-primary-50 text-primary-700">
            <HomeIcon name="pin" />{point ? t.move : t.pick}
            {point && <span>{point.lat.toFixed(5)}, {point.lng.toFixed(5)}</span>}
          </button>
          <label>{t.phone}
            <input required type="tel" autoComplete="tel" name="phone" pattern="(0|\+84)[0-9]{9,10}" title={t.phoneHint} defaultValue={listing?.phone} placeholder="09xxxxxxxx" />
          </label>
          <label>{t.description}
            <textarea name="description" maxLength={3000} rows={4} defaultValue={listing?.description} placeholder={t.descriptionHint} />
          </label>
          <div>
            <p className="mb-2">{t.photos} ({photos.length}/5)</p>
            <div className="grid grid-cols-3 gap-2">
              {photos.map((photo, index) => (
                <div key={index} className="relative">
                  <Preview photo={photo} />
                  <button type="button" disabled={busy} aria-label={t.removePhoto(index + 1)}
                    className="absolute right-1 top-1 grid size-8 place-items-center rounded-full bg-white shadow"
                    onClick={() => setPhotos(photos.filter(item => item !== photo))}><HomeIcon name="close" /></button>
                </div>
              ))}
              {photos.length < 5 && (
                <label className="relative flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-primary-300 bg-primary-50 text-xs text-primary-700 focus-within:ring-2">
                  <HomeIcon name="plus" className="size-5" />{t.addPhoto}
                  <input className="absolute inset-0 size-full cursor-pointer opacity-0" disabled={busy} type="file" multiple
                    accept="image/jpeg,image/png,image/webp" onChange={event => {
                      const files = Array.from(event.target.files ?? [])
                      event.target.value = ''
                      void add(files)
                    }} />
                </label>
              )}
            </div>
            <p className="mt-2 text-xs font-normal text-slate-500">{t.photoHint}</p>
          </div>
          <p className="rounded-xl bg-blue-50 p-3 text-xs font-normal leading-5 text-blue-900">
            {t.publicNotice}
          </p>
        </form>
      </div>
      {error && <p role="alert" className="px-4 py-2 text-sm text-rose-700">{error}</p>}
      <div className="panel-actions">
        <button className="panel-action" disabled={busy} onClick={onCancel}>{t.cancel}</button>
        <button form="rental-editor" type="submit" disabled={busy} className="panel-action panel-action--primary">
          {busy ? t.working : listing ? t.update : t.publish}
        </button>
      </div>
    </>
  )
}
