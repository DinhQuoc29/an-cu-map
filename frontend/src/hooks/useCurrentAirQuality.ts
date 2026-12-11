import { queryOptions, skipToken, useQuery } from '@tanstack/react-query'
import type { CurrentAirQuality, DataField } from '@/api/types'
import type { LatLng } from '@/lib/geo'

type CurrentAirQualityResponse = (DataField<number> | { value?: undefined }) & {
  pm10?: DataField<number> | null
}

async function fetchCurrentAirQuality({ lat, lng }: LatLng, signal: AbortSignal): Promise<CurrentAirQuality | null> {
  const params = new URLSearchParams({ lat: String(lat), lng: String(lng) })
  const response = await fetch(`/api/air-quality/current?${params.toString()}`, { signal })
  if (response.status === 204) return null
  if (!response.ok) throw new Error('Current air quality unavailable')
  const data = await response.json() as CurrentAirQualityResponse
  return { aqi: data.value === undefined ? null : data, pm10: data.pm10 ?? null }
}

export function currentAirQualityOptions(location: LatLng | null) {
  return queryOptions({
    queryKey: ['current-air-quality', location?.lat, location?.lng],
    queryFn: location ? ({ signal }) => fetchCurrentAirQuality(location, signal) : skipToken,
    staleTime: 5 * 60_000,
    refetchInterval: 5 * 60_000,
    refetchOnWindowFocus: true,
    retry: false,
  })
}

export function useCurrentAirQuality(location: LatLng | null) {
  return useQuery(currentAirQualityOptions(location))
}
