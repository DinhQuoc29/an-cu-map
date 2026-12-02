import { useEffect } from 'react'
import { Layer, Source, useMap } from 'react-map-gl/maplibre'
import type { ExpressionSpecification } from 'maplibre-gl'
import type { Isochrone } from '@/api/isochrone'
import { vi } from '@/lib/i18n'

const ISOCHRONE_COLORS = { 15: '#047857', 30: '#2563eb' }
const color: ExpressionSpecification = ['match', ['get', 'contour'], 15, ISOCHRONE_COLORS[15], ISOCHRONE_COLORS[30]]

export function IsochroneLegend() {
  return (
    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
      {Object.entries(ISOCHRONE_COLORS).map(([minutes, value]) => (
        <span key={minutes} className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: value }} />
          {vi.isochrone.minutes(Number(minutes))}
        </span>
      ))}
    </div>
  )
}

export default function IsochroneLayer({ data }: { data: Isochrone }) {
  const { current: map } = useMap()
  useEffect(() => {
    if (!map) return
    let west = Infinity, east = -Infinity, south = Infinity, north = -Infinity
    for (const feature of data.features) {
      const polygons = feature.geometry.type === 'MultiPolygon' ? feature.geometry.coordinates : [feature.geometry.coordinates]
      for (const polygon of polygons) {
        for (const [lng, lat] of polygon[0] ?? []) {
          if (lng === undefined || lat === undefined) continue
          west = Math.min(west, lng)
          east = Math.max(east, lng)
          south = Math.min(south, lat)
          north = Math.max(north, lat)
        }
      }
    }
    if (Number.isFinite(west) && east > west && north > south) {
      map.fitBounds([[west, south], [east, north]], { padding: { top: 120, bottom: 150, left: 24, right: 24 }, duration: 600, maxZoom: 14 })
    }
  }, [data, map])

  return (
    <Source id="travel-area" type="geojson" data={data}>
      <Layer id="travel-area-fill" type="fill"
        layout={{ 'fill-sort-key': ['-', 30, ['get', 'contour']] }}
        paint={{ 'fill-color': color, 'fill-opacity': 0.19 }} />
      <Layer id="travel-area-outline" type="line" paint={{ 'line-color': color, 'line-width': 2 }} />
    </Source>
  )
}
