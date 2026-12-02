import { skipToken, useQuery } from '@tanstack/react-query'
import type { FloodRiskResponse } from '@/api/types'
import { isInsideHanoi, type LatLng } from '@/lib/geo'

async function fetchAssessment(location: LatLng, signal: AbortSignal): Promise<FloodRiskResponse> {
  const params = new URLSearchParams({ lat: String(location.lat), lng: String(location.lng) })
  const response = await fetch(`/api/v1/flood/assessment?${params.toString()}`, { signal })
  if (!response.ok) throw new Error('Flood assessment unavailable')
  return await response.json() as FloodRiskResponse
}

export function useFloodAssessment(location: LatLng | null) {
  const center = location && isInsideHanoi(location) ? location : null
  return useQuery({
    queryKey: ['flood-assessment', center?.lat, center?.lng],
    queryFn: center ? ({ signal }) => fetchAssessment(center, signal) : skipToken,
    refetchInterval: 30_000,
    staleTime: 20_000,
    retry: 1,
  })
}
