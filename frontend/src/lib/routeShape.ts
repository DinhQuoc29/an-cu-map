import type { LatLng } from './geo'

export type RouteCoordinate = [lng: number, lat: number]

export interface MapRoute {
  coordinates: RouteCoordinate[]
  destination: LatLng
}

/** Valhalla encodes latitude first. GeoJSON expects longitude first. */
export function decodeRouteShape(shape: string): RouteCoordinate[] | null {
  let index = 0
  let lat = 0
  let lng = 0
  const coordinates: RouteCoordinate[] = []

  function readDelta(): number | null {
    let value = 0
    for (let shift = 0; shift <= 25 && index < shape.length; shift += 5) {
      const chunk = shape.charCodeAt(index++) - 63
      if (chunk < 0 || chunk > 63) return null
      value |= (chunk & 31) << shift
      if (chunk < 32) return (value & 1) === 0 ? value >>> 1 : -(value >>> 1) - 1
    }
    return null
  }

  while (index < shape.length) {
    const latDelta = readDelta()
    const lngDelta = readDelta()
    if (latDelta == null || lngDelta == null) return null
    lat += latDelta
    lng += lngDelta
    if (Math.abs(lat) > 90_000_000 || Math.abs(lng) > 180_000_000) return null
    coordinates.push([lng / 1_000_000, lat / 1_000_000])
  }

  return coordinates.length >= 2 ? coordinates : null
}
