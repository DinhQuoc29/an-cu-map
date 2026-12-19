import { useEffect, useMemo, useState } from 'react'
import { Marker, useMap } from 'react-map-gl/maplibre'
import Supercluster from 'supercluster'
import { price, type RentalPoint } from '@/api/rentals'
import { rentalLabels as t } from '@/lib/rentalLabels'

interface Props {
  ranked?: boolean
  focused?: number
  points: RentalPoint[]
  onOpen: (id: number, index: number) => void
}

export default function RentalMarkers({ points, onOpen, ranked, focused }: Props) {
  if (!ranked) return <ClusterMarkers points={points} onOpen={onOpen} />
  return points.map((item, index) => <Marker key={item.id} latitude={item.lat} longitude={item.lng}
    style={{ zIndex: focused === item.id ? 2 : 1 }}>
    <button type="button" onClick={() => onOpen(item.id,index)} aria-label={`Nhà hạng ${index+1}, ${price(item.rent)}`}
      aria-pressed={focused===item.id} className="grid size-9 place-items-center rounded-full border-2 border-white bg-primary-600 text-sm font-bold text-white shadow-lg aria-pressed:bg-emerald-700 aria-pressed:ring-4 aria-pressed:ring-emerald-400/40">
      {index+1}
    </button>
  </Marker>)
}

function ClusterMarkers({ points, onOpen }: Props) {
  const { current: map } = useMap()
  const [zoom, setZoom] = useState(10)
  const index = useMemo(() => new Supercluster<{ offset: number }, Record<string, never>>({
    radius: 78, maxZoom: 16,
  }).load(points.map(({ lat, lng }, offset) => ({
    type: 'Feature', geometry: { type: 'Point', coordinates: [lng, lat] }, properties: { offset },
  }))), [points])

  useEffect(() => {
    if (!map) return
    const update = () => setZoom(Math.floor(map.getZoom()))
    update()
    map.on('zoom', update)
    return () => { map.off('zoom', update) }
  }, [map])

  const features = index.getClusters([-180, -90, 180, 90], zoom)
  return features.map(({ geometry, properties }) => {
    const [lng, lat] = geometry.coordinates
    if (lng == null || lat == null) return null
    if ('cluster' in properties) {
      const { cluster_id: id, point_count: count } = properties
      return (
        <Marker key={`group-${id}`} longitude={lng} latitude={lat}>
          <button type="button" aria-label={t.cluster(count)}
            className="grid size-10 place-items-center rounded-full border-2 border-white bg-primary-700 text-sm font-bold text-white shadow-lg ring-4 ring-primary-500/20 hover:bg-primary-800"
            onClick={() => map?.easeTo({
              center: [lng, lat], zoom: index.getClusterExpansionZoom(id),
              duration: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 320,
            })}>
            {count}
          </button>
        </Marker>
      )
    }
    const item = points[properties.offset]
    if (!item) return null
    return (
      <Marker key={item.id} latitude={lat} longitude={lng} anchor="bottom">
        <button type="button" onClick={() => onOpen(item.id, properties.offset)}
          aria-label={t.marker(price(item.rent))}
          className="whitespace-nowrap rounded-full border-2 border-white bg-primary-600 px-2 py-1 text-xs font-bold text-white shadow-md hover:bg-primary-800">
          {(item.rent / 1e6).toLocaleString('vi-VN', { maximumFractionDigits: 2 })} tr
        </button>
      </Marker>
    )
  })
}
