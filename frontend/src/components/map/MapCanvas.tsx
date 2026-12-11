import FloodLayer from './FloodLayer'
import MapView from './MapView'
import AmenityLayer from './AmenityLayer'
import IsochroneLayer from './IsochroneLayer'
import type { Isochrone } from '@/api/isochrone'
import type { AmenityItem, CommunityFloodReport, FloodEvidence } from '@/api/types'
import type { LatLng } from '@/lib/geo'
import type { MapRoute } from '@/lib/routeShape'
import { vi } from '@/lib/i18n'

interface MapCanvasProps {
  onLocationSelect: (position: LatLng, label?: string | null) => void
  selectedLocation: LatLng | null
  center: LatLng | null
  route?: MapRoute
  isochrone?: Isochrone
  floodReports?: CommunityFloodReport[]
  amenityItems?: AmenityItem[]
  floodEvidence?: FloodEvidence[]
  panelOpen?: boolean
}

export default function MapCanvas({
  onLocationSelect,
  selectedLocation,
  center,
  route,
  isochrone,
  floodReports,
  amenityItems,
  floodEvidence,
  panelOpen,
}: MapCanvasProps) {
  return (
    <MapView onLocationSelect={onLocationSelect} selectedLocation={selectedLocation} center={center} panelOpen={panelOpen} route={route}>
      {isochrone && <IsochroneLayer data={isochrone} />}
      <FloodLayer evidence={floodEvidence ?? []} reports={floodReports ?? []} />
      {selectedLocation && (
        <details className="flood-legend">
          <summary className="flex items-center gap-1.5">
            <span aria-hidden="true" className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-amber-100 text-[10px] font-bold text-amber-900">◷</span>
            <span aria-hidden="true" className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-cyan-700 text-[10px] font-bold text-white">≈</span>
            <span>{vi.flood.mapLegend}</span>
          </summary>
          <div className="mt-2 space-y-1.5 border-t border-slate-100 pt-2">
            <p className="flex items-center gap-2 !mt-0">
              <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-100 text-xs font-bold text-amber-900">◷</span>
              <span>{vi.flood.mapHistorical}</span>
            </p>
            <p className="flex items-center gap-2 !mt-0">
              <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-cyan-700 text-xs font-bold text-white">≈</span>
              <span>{vi.flood.mapCommunity}</span>
            </p>
          </div>
        </details>
      )}
      {selectedLocation && amenityItems && <AmenityLayer items={amenityItems} />}
    </MapView>
  )
}
