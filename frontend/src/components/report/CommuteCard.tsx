import { vi } from '@/lib/i18n'
import { formatDuration, formatDistance } from '@/lib/geo'
import type { CommuteDestination, RouteResult, TravelMode } from '@/api/types'
import LoadingSpinner from '@/components/common/LoadingSpinner'
import TravelModeIcon from '@/components/common/TravelModeIcon'
import CommuteInput from './CommuteInput'
import SourceBadge from '@/components/common/SourceBadge'
import ConfidenceBadge from '@/components/common/ConfidenceBadge'

interface CommuteCardProps {
  data: RouteResult[] | null
  isLoading: boolean
  onDestChange: (dest: CommuteDestination | null) => void
  destination?: CommuteDestination | null
  onModeChange: (mode: TravelMode) => void
  currentMode: TravelMode
  hasDest: boolean
  onRetry: () => void
}

export default function CommuteCard({
  data,
  isLoading,
  onDestChange,
  destination,
  onModeChange,
  currentMode,
  hasDest,
  onRetry,
}: CommuteCardProps) {
  return (
    <div className="report-card">
      <div className="mb-3 flex items-center gap-2">
        <TravelModeIcon mode={currentMode} size="md" />
        <h3 className="text-sm font-bold text-slate-900">{vi.commute.title}</h3>
      </div>

      {/* Luôn hiện CommuteInput để có thể đổi điểm đến */}
      <CommuteInput
        onDestChange={onDestChange}
        destination={destination}
        onModeChange={onModeChange}
        currentMode={currentMode}
      />

      {/* Kết quả */}
      <div className="mt-3">
        {!hasDest && (
          <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-500">{vi.commute.noDestination}</p>
        )}

        {hasDest && isLoading && (
          <LoadingSpinner size="sm" label={vi.commute.loading} />
        )}

        {hasDest && !isLoading && (!data || data.length === 0) && (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <p className="text-sm text-slate-600" role="status">{vi.commute.unavailable}</p>
            <button
              type="button"
              onClick={onRetry}
              className="mt-2 rounded-xl bg-primary-50 px-3 py-2 text-xs font-semibold text-primary-700 hover:bg-primary-100"
            >
              {vi.commute.retry}
            </button>
          </div>
        )}

        {hasDest && !isLoading && data && data.length > 0 && (
          <div className="grid grid-cols-2 gap-2">
            {data.map((route) => {
              const selected = route.mode === currentMode
              return (
                <button
                  key={route.mode}
                  type="button"
                  onClick={() => onModeChange(route.mode)}
                  className={`rounded-xl border p-2.5 text-left transition-all ${
                    selected
                      ? 'border-primary-500 bg-primary-50/70 ring-1 ring-primary-500/20'
                      : 'border-slate-200/80 bg-slate-50/60 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-xs text-slate-600">
                    <TravelModeIcon mode={route.mode} size="sm" />
                    <span className={selected ? 'font-semibold text-primary-800' : 'font-medium'}>
                      {vi.commute.modes[route.mode]}
                    </span>
                  </div>
                  <p className="mt-1 text-base font-bold text-slate-900">{formatDuration(route.durationS)}</p>
                  <p className="text-xs font-mono text-slate-500">{formatDistance(route.distanceM)}</p>
                </button>
              )
            })}
          </div>
        )}
      </div>

      <p className="mt-3 rounded-xl bg-slate-50 p-2.5 text-[11px] italic text-slate-500">{vi.commute.disclaimer}</p>
      {hasDest && !isLoading && !!data?.length && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
          <span>Valhalla / OpenStreetMap</span>
          <SourceBadge sourceType="MODELED" />
          <ConfidenceBadge confidence={null} />
        </div>
      )}
    </div>
  )
}
