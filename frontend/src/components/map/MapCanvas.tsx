import FloodLayer from './FloodLayer'
import MapView from './MapView'
import AmenityLayer from './AmenityLayer'
import IsochroneLayer from './IsochroneLayer'
import type { Isochrone } from '@/api/isochrone'
import type { AmenityItem, CommunityFloodReport, FloodEvidence } from '@/api/types'
import type { LatLng } from '@/lib/geo'
import { vi } from '@/lib/i18n'

interface MapCanvasProps {
  onLocationSelect: (position: LatLng, label?: string | null) => void
  selectedLocation: LatLng | null
  center: LatLng | null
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
  isochrone,
  floodReports,
  amenityItems,
  floodEvidence,
  panelOpen,
}: MapCanvasProps) {
  return (
    <MapView onLocationSelect={onLocationSelect} selectedLocation={selectedLocation} center={center} panelOpen={panelOpen}>
      {isochrone && <IsochroneLayer data={isochrone} />}
      <FloodLayer evidence={floodEvidence ?? []} reports={floodReports ?? []} />
      {selectedLocation && <details className="flood-legend">
        <summary>{vi.flood.mapLegend}</summary>
        <p><span className="text-amber-700">◷</span> {vi.flood.mapHistorical}</p>
        <p><span className="text-cyan-700">≈</span> {vi.flood.mapCommunity}</p>
      </details>}
      {selectedLocation && amenityItems && <AmenityLayer items={amenityItems} />}
    </MapView>
  )
}
