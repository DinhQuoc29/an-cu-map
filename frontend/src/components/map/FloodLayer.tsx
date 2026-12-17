import { useState } from 'react'
import { Marker, Popup } from 'react-map-gl/maplibre'
import type { FloodEvidence } from '@/api/types'
import { vi } from '@/lib/i18n'

interface Props { evidence: FloodEvidence[] }

export default function FloodLayer({ evidence }: Props) {
  const [openKey, setOpenKey] = useState<string | null>(null)
  const points = evidence.filter((item): item is FloodEvidence & { lat: number; lng: number } =>
    typeof item.lat === 'number' && Number.isFinite(item.lat) && typeof item.lng === 'number' && Number.isFinite(item.lng))
    .map(item => ({ key: `history-${item.id}`, lat: item.lat, lng: item.lng,
      title: item.locationLabel, detail: `${item.eventDate} · ${item.sourceName}`, depth: item.depthCm,
      precision: item.locationPrecisionM, url: item.sourceUrl }))
  const open = points.find(point => point.key === openKey)
  return <>
    {points.map(point => <Marker key={point.key} latitude={point.lat} longitude={point.lng} anchor="center">
      <button type="button" className="ancu-flood-marker flood-marker--history"
        aria-label={`${vi.flood.mapHistorical}: ${point.title} · ${point.detail}`}
        aria-expanded={point.key === openKey}
        onClick={event => { event.stopPropagation(); setOpenKey(point.key === openKey ? null : point.key) }}>
        <span aria-hidden="true">◷</span>
      </button>
    </Marker>)}
    {open && <Popup latitude={open.lat} longitude={open.lng} anchor="bottom" offset={22} maxWidth="260px"
      closeOnClick={false} onClose={() => setOpenKey(null)}>
      <div className="space-y-1 text-xs text-slate-600" onClick={event => event.stopPropagation()}>
        <p className="font-semibold text-slate-900">{vi.flood.mapHistorical}</p>
        <p className="font-medium">{open.title}</p><p>{open.detail}</p>
        {open.depth !== null && <p>{vi.flood.reportedDepth}: {open.depth} cm</p>}
        {open.precision !== null && <p>{vi.flood.approximate}: ~{open.precision} m</p>}
        {open.url && /^https?:\/\//.test(open.url) && <a href={open.url} target="_blank" rel="noopener noreferrer" className="text-primary-700 underline">{vi.flood.sourceLink}</a>}
        <p>{vi.flood.historicalDisclaimer}</p>
      </div>
    </Popup>}
  </>
}
