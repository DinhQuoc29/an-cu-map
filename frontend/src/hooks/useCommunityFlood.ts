import { skipToken, useQuery } from '@tanstack/react-query'
import { fetchCommunityFlood } from '@/api/communityFlood'
import { isInsideHanoi, type LatLng } from '@/lib/geo'

export function useCommunityFlood(location: LatLng | null) {
  const center = location && isInsideHanoi(location) ? location : null
  return useQuery({
    queryKey: ['community-flood', center?.lat, center?.lng],
    queryFn: center ? ({ signal }) => fetchCommunityFlood(center, signal) : skipToken,
    refetchInterval: 30_000,
    staleTime: 15_000,
  })
}
