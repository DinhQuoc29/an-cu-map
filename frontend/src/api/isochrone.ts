import type { FeatureCollection, MultiPolygon, Polygon } from 'geojson'
import type { LatLng } from '@/lib/geo'
import type { TravelMode } from './types'

export type Isochrone = FeatureCollection<Polygon | MultiPolygon, { contour: number }>

export async function fetchIsochrone(location: LatLng, mode: TravelMode, signal?: AbortSignal): Promise<Isochrone> {
  const params = new URLSearchParams({ lat: String(location.lat), lng: String(location.lng), mode })
  const response = await fetch(`/api/routing/isochrone?${params.toString()}`, { signal })
  if (!response.ok) throw new Error('Could not load isochrone')
  return await response.json() as Isochrone
}
