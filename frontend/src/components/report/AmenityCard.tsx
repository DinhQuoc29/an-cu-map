import { vi } from '@/lib/i18n'
import { formatDistance } from '@/lib/geo'
import type { AmenitiesResponse, AmenityCategory } from '@/api/types'
import LoadingSpinner from '@/components/common/LoadingSpinner'
import ErrorState from '@/components/common/ErrorState'

interface AmenityCardProps {
  data: AmenitiesResponse | null
  isLoading: boolean
  onRetry?: () => void
}

/** Icon cho từng loại tiện ích */
const CATEGORY_ICONS: Record<AmenityCategory, string> = {
  fuel: '⛽',
  hospital:    '🏥',
  clinic:      '🩺',
  school:      '🏫',
  market:      '🛒',
  supermarket: '🏪',
}

export default function AmenityCard({ data, isLoading, onRetry }: AmenityCardProps) {
  if (isLoading) {
    return (
      <div className="report-card">
        <h3 className="text-sm font-semibold text-gray-800 mb-1">{vi.amenity.title}</h3>
        <LoadingSpinner size="sm" label="Đang tải dữ liệu tiện ích…" />
      </div>
    )
  }

  if (!data) {
    return (
      <div className="report-card">
        <h3 className="text-sm font-semibold text-gray-800 mb-1">{vi.amenity.title}</h3>
        <ErrorState message={vi.amenity.unavailable} onRetry={onRetry} />
      </div>
    )
  }

  if (data.items.length === 0) {
    return (
      <div className="report-card">
        <h3 className="text-sm font-semibold text-gray-800 mb-1">{vi.amenity.title}</h3>
        <p className="text-sm text-gray-400">{vi.amenity.noData}</p>
      </div>
    )
  }

  return (
    <div className="report-card">
      <h3 className="text-sm font-semibold text-gray-800 mb-2">{vi.amenity.title}</h3>

      {data.accessScore != null && !!data.categoryStats?.length && (
        <details className="mb-3 rounded-lg bg-primary-50 p-2.5 text-sm text-gray-800">
          <summary className="cursor-pointer font-semibold">{vi.amenity.score} · {data.accessScore}/100</summary>
          <p className="mt-2 text-xs text-gray-700">{vi.amenity.formula}</p>
          <dl className="mt-2 space-y-1 text-xs">
            {data.categoryStats.map(stat => (
              <div className="flex flex-wrap justify-between gap-x-2" key={stat.category}>
                <dt>{vi.amenity.categories[stat.category]}</dt>
                <dd>{vi.amenity.count(stat.count)}{stat.nearestDistanceM !== null &&
                  ` · ${vi.amenity.nearest(formatDistance(stat.nearestDistanceM))}`}</dd>
              </div>
            ))}
          </dl>
        </details>
      )}

      <ul className="space-y-1.5">
        {data.items.map((item) => (
          <li key={item.id} className="flex items-center gap-2 text-sm">
            <span className="text-base w-5 text-center flex-shrink-0">
              {CATEGORY_ICONS[item.category]}
            </span>
            <div className="flex-1 min-w-0">
              <span className="text-gray-700 truncate block">
                {item.name ?? vi.amenity.categories[item.category]}
              </span>
              <span className="text-xs text-gray-400">
                {vi.amenity.categories[item.category]}
              </span>
            </div>
            <span className="text-xs text-gray-500 flex-shrink-0 font-mono">
              {formatDistance(item.distanceM)}
            </span>
          </li>
        ))}
      </ul>

      <p className="text-xs text-gray-400 mt-2">
        Trong bán kính {(data.radiusM / 1000).toFixed(0)} km · © OpenStreetMap
      </p>
    </div>
  )
}
