import { useMemo } from 'react'
import { Layer, Source } from 'react-map-gl/maplibre'
import type { Feature, LineString } from 'geojson'
import type { RouteCoordinate } from '@/lib/routeShape'

const lineLayout = { 'line-cap': 'round', 'line-join': 'round' } as const

export default function RouteLayer({ coordinates }: { coordinates: RouteCoordinate[] }) {
  const data = useMemo<Feature<LineString>>(() => ({
    type: 'Feature',
    properties: {},
    geometry: { type: 'LineString', coordinates },
  }), [coordinates])

  return (
    <Source id="commute-route" type="geojson" data={data}>
      <Layer id="commute-route-outline" type="line" layout={lineLayout}
        paint={{ 'line-color': '#fff', 'line-width': 9 }} />
      <Layer id="commute-route-line" type="line" layout={lineLayout}
        paint={{ 'line-color': '#2563eb', 'line-width': 5 }} />
    </Source>
  )
}
