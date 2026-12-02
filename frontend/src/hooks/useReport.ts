import { queryOptions, skipToken, useQuery } from '@tanstack/react-query'
import { fetchReport } from '@/api/report'
import type { ReportParams, TravelMode } from '@/api/types'
import type { LatLng } from '@/lib/geo'

export function toReportParams(location: LatLng, destination: LatLng | null, mode: TravelMode): ReportParams {
  return {
    lat: location.lat,
    lng: location.lng,
    ...(destination ? { destLat: destination.lat, destLng: destination.lng, mode } : {}),
  }
}

export function reportOptions(params: ReportParams | null) {
  return queryOptions({
    queryKey: ['report', params],
    queryFn: params ? ({ signal }) => fetchReport(params, signal) : skipToken,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  })
}

/**
 * Hook lấy báo cáo vị trí từ /api/report.
 * Chỉ fetch khi params không null.
 * Cache 5 phút — dữ liệu địa lý không thay đổi nhanh.
 */
export function useReport(params: ReportParams | null) {
  return useQuery(reportOptions(params))
}
