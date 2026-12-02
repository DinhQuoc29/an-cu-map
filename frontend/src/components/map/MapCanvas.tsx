import { Marker } from 'react-map-gl/maplibre'
import MapView from './MapView'
import AmenityLayer from './AmenityLayer'
import IsochroneLayer from './IsochroneLayer'
import type { Isochrone } from '@/api/isochrone'
import type { AmenityItem, CommunityFloodReport } from '@/api/types'
import type { LatLng } from '@/lib/geo'
import { vi } from '@/lib/i18n'

interface MapCanvasProps {
  onLocationSelect: (position: LatLng, label?: string | null) => void
  selectedLocation: LatLng | null
  center: LatLng | null
  isochrone?: Isochrone
  floodReports?: CommunityFloodReport[]
  amenityItems?: AmenityItem[]
}

export default function MapCanvas({
  onLocationSelect,
  selectedLocation,
  center,
  isochrone,
  floodReports,
  amenityItems,
}: MapCanvasProps) {
  return (
    <MapView onLocationSelect={onLocationSelect} selectedLocation={selectedLocation} center={center}>
      {isochrone && <IsochroneLayer data={isochrone} />}
      {floodReports?.filter(report => report.status === 'VERIFIED').map(report => (
        <Marker key={report.id} latitude={report.lat} longitude={report.lng} anchor="center">
          <button type="button" aria-label={vi.communityFlood.verified} title={vi.communityFlood.verified}
            className="ancu-flood-marker flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-cyan-700 text-white shadow-md"
            onClick={event => { event.stopPropagation(); onLocationSelect(report) }}>
            <span aria-hidden="true">🌊</span>
          </button>
        </Marker>
      ))}
      {selectedLocation && amenityItems && <AmenityLayer items={amenityItems} />}
    </MapView>
  )
}
