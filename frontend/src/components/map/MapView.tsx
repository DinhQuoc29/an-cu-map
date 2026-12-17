import { useState, useCallback, useRef, useEffect } from 'react'
import Map, { NavigationControl, AttributionControl } from 'react-map-gl/maplibre'
import type { MapRef, MapMouseEvent } from 'react-map-gl/maplibre'
import { LngLatBounds } from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import type { LatLng } from '@/lib/geo'
import { HANOI_CENTER, HANOI_DEFAULT_ZOOM } from '@/lib/geo'
import type { MapRoute } from '@/lib/routeShape'
import { vi } from '@/lib/i18n'
import LocationMarker from './LocationMarker'
import RouteLayer from './RouteLayer'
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
  compareOpen?: boolean
  rentalPoints?: LatLng[]
  center?: LatLng | null
  route?: MapRoute
  /** Render thêm vào trong <Map> (marker tiện ích, isochrone...) */
  children?: ReactNode
}

export default function MapView({ onLocationSelect, selectedLocation, center, children, panelOpen, compareOpen, rentalPoints, route }: MapViewProps) {
  const [cursor, setCursor] = useState<'crosshair' | 'grab'>('grab')
  const mapRef = useRef<MapRef | null>(null)

  const reposition = useCallback(() => {
    const map = mapRef.current
    if (!map) return
    const desktop = window.matchMedia('(min-width: 900px)').matches
    const duration = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 400
    const padding = { top: route ? 100 : 140, right: 50, left: panelOpen && desktop ? 476 : 24,
      bottom: panelOpen && !desktop ? window.innerHeight * 0.55 : 80 }
    const panel = compareOpen && document.getElementById('compare-sheet')?.getBoundingClientRect()
    if (panel) {
      if (desktop) padding.left = panel.right + 20
      else {
        // Keep the pin below the filters and to the left of the flood legend.
        padding.top = Math.min(136, panel.top - 8)
        padding.left = 0
        padding.right = Math.min(224, window.innerWidth - 80)
        padding.bottom = panel.height
      }
    }

    if (rentalPoints && panelOpen && !desktop) {
      padding.top = 78
      padding.bottom = Math.min(window.innerHeight - 120, Math.max(340, window.innerHeight * 0.55))
    }
    if (rentalPoints?.length) {
      const bounds = new LngLatBounds()
      rentalPoints.forEach(point => bounds.extend([point.lng, point.lat]))
      map.setPadding(padding)
      map.fitBounds(bounds, { padding: 16, duration, maxZoom: 15, linear: true })
      return
    }

    if (route) {
      const bounds = new LngLatBounds()
      for (const coordinate of route.coordinates) bounds.extend(coordinate)
      bounds.extend([route.destination.lng, route.destination.lat])
      if (selectedLocation) bounds.extend([selectedLocation.lng, selectedLocation.lat])
      // MapLibre uses existing camera padding when fitting bounds.
      map.setPadding(padding)
      map.fitBounds(bounds, { padding: 20, duration, maxZoom: 16, linear: true })
      return
    }

    const position = selectedLocation ?? center
    map.easeTo({
      ...(position ? { center: [position.lng, position.lat] as [number, number] } : {}),
      ...(center ? { zoom: 15 } : {}),
      padding,
      duration,
    })
  }, [center, selectedLocation, panelOpen, compareOpen, rentalPoints, route])

  useEffect(() => {
    reposition()
    window.addEventListener('resize', reposition)
    const panel = compareOpen ? document.getElementById('compare-sheet') : null
    const observer = panel && typeof ResizeObserver !== 'undefined' ? new ResizeObserver(reposition) : null
    if (panel) observer?.observe(panel)
    return () => {
      observer?.disconnect()
      window.removeEventListener('resize', reposition)
    }
  }, [compareOpen, reposition])

  const handleClick = useCallback(
    (e: MapMouseEvent) => {
      const target = e.originalEvent.target
      if (target instanceof Element && target.closest('.amenity-marker, .ancu-flood-marker, .ancu-location-marker, .maplibregl-popup')) {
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
      onLoad={reposition}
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
      {route && <RouteLayer coordinates={route.coordinates} />}
      {route && <LocationMarker position={route.destination} destination />}
    </Map>
  )
}
