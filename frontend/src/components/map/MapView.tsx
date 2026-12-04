import { useState, useCallback, useRef, useEffect } from 'react'
import Map, { NavigationControl, AttributionControl } from 'react-map-gl/maplibre'
import type { MapRef, MapMouseEvent } from 'react-map-gl/maplibre'
import 'maplibre-gl/dist/maplibre-gl.css'
import type { LatLng } from '@/lib/geo'
import { HANOI_CENTER, HANOI_DEFAULT_ZOOM } from '@/lib/geo'
import { vi } from '@/lib/i18n'
import LocationMarker from './LocationMarker'
import type { ReactNode } from 'react'

/**
 * Sử dụng CARTO Voyager style (dựa trên OpenStreetMap data)
 * - Vector tiles miễn phí, không cần key, CDN toàn cầu tốc độ cao.
 * - Hiển thị sắc nét sông hồ, đường sá, tòa nhà tại Hà Nội.
 * Attribution bắt buộc: © OpenStreetMap contributors © CARTO
 */
const MAP_STYLE = 'https://basemaps.cartocdn.com/gl/voyager-gl-style/style.json'

interface MapViewProps {
  onLocationSelect: (pos: LatLng) => void
  selectedLocation: LatLng | null
  panelOpen?: boolean
  center?: LatLng | null
  /** Render thêm vào trong <Map> (marker tiện ích, isochrone...) */
  children?: ReactNode
}

export default function MapView({ onLocationSelect, selectedLocation, center, children, panelOpen }: MapViewProps) {
  const [cursor, setCursor] = useState<'crosshair' | 'grab'>('grab')
  const mapRef = useRef<MapRef | null>(null)

  useEffect(() => {
    const reposition = () => {
      const map = mapRef.current
      if (!map) return
      const desktop = window.matchMedia('(min-width: 900px)').matches
      const position = selectedLocation ?? center
      map.easeTo({
        ...(position ? { center: [position.lng, position.lat] as [number, number] } : {}),
        ...(center ? { zoom: 15 } : {}),
        padding: { top: 140, right: 50, left: panelOpen && desktop ? 476 : 24,
          bottom: panelOpen && !desktop ? window.innerHeight * 0.55 : 80 },
        duration: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 400,
      })
    }
    reposition()
    window.addEventListener('resize', reposition)
    return () => window.removeEventListener('resize', reposition)
  }, [center, selectedLocation, panelOpen])

  const handleClick = useCallback(
    (e: MapMouseEvent) => {
      const target = e.originalEvent.target
      if (target instanceof Element && target.closest('.amenity-marker, .ancu-flood-marker, .maplibregl-popup')) {
        return
      }
      const { lat, lng } = e.lngLat
      onLocationSelect({ lat, lng })
    },
    [onLocationSelect],
  )

  return (
    <Map
      ref={mapRef}
      initialViewState={{
        longitude: HANOI_CENTER.lng,
        latitude: HANOI_CENTER.lat,
        zoom: HANOI_DEFAULT_ZOOM,
      }}
      style={{ width: '100%', height: '100%' }}
      mapStyle={MAP_STYLE}
      cursor={cursor}
      onClick={handleClick}
      onMouseEnter={() => setCursor('crosshair')}
      onMouseLeave={() => setCursor('grab')}
      attributionControl={false}
    >
      <NavigationControl position="top-right" />
      <AttributionControl
        compact
        customAttribution={vi.map.attribution}
        position="bottom-left"
      />

      {selectedLocation && (
        <LocationMarker position={selectedLocation} />
      )}

      {/* Marker/lớp bổ sung (tiện ích, isochrone...) — cần Map context */}
      {children}
    </Map>
  )
}
