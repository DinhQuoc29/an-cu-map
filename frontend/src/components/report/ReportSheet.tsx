import { isInsideHanoi, type LatLng } from '@/lib/geo'
import type { CommuteDestination, TravelMode } from '@/api/types'
import { vi } from '@/lib/i18n'
import { toReportParams, useReport } from '@/hooks/useReport'
import { useFloodAssessment } from '@/hooks/useFloodAssessment'
import FloodCard from './FloodCard'
import AirQualityCard from './AirQualityCard'
import CommuteCard from './CommuteCard'
import AmenityCard from './AmenityCard'
import CardErrorBoundary from '@/components/common/CardErrorBoundary'
import CommunityFloodCard from './CommunityFloodCard'

interface ReportSheetProps {
  location: LatLng | null
  isOpen: boolean
  onClose: () => void
  destination: CommuteDestination | null
  mode: TravelMode
  onDestination: (destination: CommuteDestination | null) => void
  onMode: (mode: TravelMode) => void
  onAddLocation: () => void
  onShowIsochrone: () => void
  comparisonState: 'available' | 'saved' | 'full'
}

/**
 * Bottom sheet trượt lên khi người dùng click bản đồ.
 * Wire tất cả card vào /api/report thật.
 * Mỗi card được bọc trong CardErrorBoundary — một card lỗi không sập cả báo cáo.
 */
export default function ReportSheet({ location, isOpen, onClose, destination, mode, onDestination, onMode,
  onAddLocation, onShowIsochrone, comparisonState }: ReportSheetProps) {
  const { data, isLoading, isFetching, refetch } = useReport(isOpen && location ? toReportParams(location, destination, mode) : null)
  const flood = useFloodAssessment(isOpen ? location : null)
  if (!isOpen || !location) return null

  return (
    <>
      {/* Overlay mờ phía sau */}
      <div className="pointer-events-none fixed inset-0 bg-black/20 z-40" aria-hidden="true" />

      <div
        className="bottom-sheet bottom-sheet--visible"
        role="dialog"
        aria-label={vi.report.title}
      >
        {/* Drag handle */}
        <div className="sheet-handle" />

        {/* Header */}
        <div className="flex items-center justify-between px-4 pb-2">
          <div>
            <h2 className="text-base font-bold text-gray-900">{vi.report.title}</h2>
            <p className="text-xs text-gray-500 font-mono mt-0.5">
              {vi.report.coords(location.lat, location.lng)}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-gray-100 transition-colors"
            aria-label={vi.report.close}
          >
            <svg className="h-5 w-5 text-gray-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="flex flex-wrap gap-2 px-4 pb-3 text-sm">
          <button type="button" onClick={onAddLocation} disabled={comparisonState !== 'available'}
            className="rounded-lg bg-primary-50 px-3 py-2 font-medium text-primary-700 disabled:bg-gray-100 disabled:text-gray-500">
            {comparisonState === 'saved' ? vi.compare.added : comparisonState === 'full' ? vi.compare.full : vi.compare.add}
          </button>
          {isInsideHanoi(location) && <button type="button" onClick={onShowIsochrone}
            className="rounded-lg bg-primary-50 px-3 py-2 font-medium text-primary-700">
            {vi.isochrone.show}
          </button>}
        </div>

        {/* Cards báo cáo */}
          <div className="px-4 pb-8 space-y-3">
            <CardErrorBoundary label="nguy cơ ngập">
              <FloodCard data={flood.data ?? data?.floodRisk ?? null} isLoading={!flood.data && !data?.floodRisk && (isLoading || flood.isLoading)} />
            </CardErrorBoundary>

            <CardErrorBoundary label={vi.communityFlood.title}>
              <CommunityFloodCard key={`${location.lat},${location.lng}`} location={location} />
            </CardErrorBoundary>

            <CardErrorBoundary label="chất lượng không khí">
              <AirQualityCard data={data?.airQuality ?? null} isLoading={isLoading} />
            </CardErrorBoundary>

            <CardErrorBoundary label="thời gian di chuyển">
              <CommuteCard
                data={data?.commute ?? null}
                isLoading={isFetching && destination !== null}
                onRetry={() => { void refetch() }}
                onDestChange={onDestination}
                onModeChange={onMode}
                currentMode={mode}
                destination={destination}
                hasDest={destination !== null}
              />
            </CardErrorBoundary>

            <CardErrorBoundary label="tiện ích gần nhất">
              <AmenityCard data={data?.amenities ?? null} isLoading={isLoading} />
            </CardErrorBoundary>
          </div>
      </div>
    </>
  )
}
