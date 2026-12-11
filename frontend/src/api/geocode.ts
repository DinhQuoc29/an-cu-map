import type { GeocodeResult } from './types'
import type { LatLng } from '@/lib/geo'

/**
 * Tìm kiếm địa điểm và địa chỉ qua backend proxy /api/geocode → Photon.
 */
export async function geocodeSearch(query: string, signal?: AbortSignal): Promise<GeocodeResult[]> {
  if (!query.trim()) return []

  const params = new URLSearchParams({ q: query })
  const res = await fetch(`/api/geocode?${params.toString()}`, { signal })

  if (!res.ok) throw new Error(`Geocode error: ${String(res.status)}`)

  const data = (await res.json()) as Array<{
    placeId: string
    displayName: string
    lat: number
    lng: number
    boundingBox?: number[]
  }>

  return data.map((item) => ({
    placeId: item.placeId,
    displayName: item.displayName,
    lat: item.lat,
    lng: item.lng,
    boundingBox: item.boundingBox as [number, number, number, number] | undefined,
  }))
}

export async function reverseGeocode(position: LatLng, signal?: AbortSignal): Promise<string | null> {
  const params = new URLSearchParams({ lat: String(position.lat), lng: String(position.lng) })
  const res = await fetch(`/api/geocode/reverse?${params.toString()}`, { signal })

  if (res.status === 204) return null
  if (!res.ok) throw new Error(`Reverse geocode error: ${String(res.status)}`)

  const { displayName } = (await res.json()) as { displayName: string }
  return displayName
}
