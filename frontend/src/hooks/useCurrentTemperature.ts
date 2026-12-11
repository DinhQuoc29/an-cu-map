import { skipToken, useQuery } from '@tanstack/react-query'
import type { DataField } from '@/api/types'
import type { LatLng } from '@/lib/geo'

async function fetchCurrentTemperature({ lat, lng }: LatLng, signal: AbortSignal): Promise<DataField<number> | null> {
  const params = new URLSearchParams({ lat: String(lat), lng: String(lng) })
  const response = await fetch(`/api/weather/current?${params.toString()}`, { signal })
  if (response.status === 204) return null
  if (!response.ok) throw new Error('Current temperature unavailable')
  return await response.json() as DataField<number>
}

export function useCurrentTemperature(location: LatLng | null) {
  return useQuery({
    queryKey: ['current-temperature', location?.lat, location?.lng],
    queryFn: location ? ({ signal }) => fetchCurrentTemperature(location, signal) : skipToken,
    staleTime: 10 * 60_000,
    refetchInterval: 10 * 60_000,
    refetchOnWindowFocus: true,
    retry: false,
  })
}
