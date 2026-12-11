import { useState } from 'react'
import { vi } from '@/lib/i18n'
import { formatDistance } from '@/lib/geo'
import type { AmenitiesResponse, AmenityCategory } from '@/api/types'
import LoadingSpinner from '@/components/common/LoadingSpinner'
import ErrorState from '@/components/common/ErrorState'
import AmenityIcon from '@/components/common/AmenityIcon'

interface AmenityCardProps {
  data: AmenitiesResponse | null
  isLoading: boolean
  onRetry?: () => void
}

export default function AmenityCard({ data, isLoading, onRetry }: AmenityCardProps) {
  const [selectedCategory, setSelectedCategory] = useState<AmenityCategory | 'all'>('all')

  if (isLoading) {
    return (
      <div className="report-card">
        <div className="mb-2 flex items-center gap-2">
          <img src="/point-of-interest.png" alt="" aria-hidden="true" className="h-5 w-5 object-contain" />
          <h3 className="text-sm font-bold text-slate-900">{vi.amenity.title}</h3>
        </div>
        <LoadingSpinner size="sm" label="Đang tải dữ liệu tiện ích…" />
      </div>
    )
  }

  if (!data) {
    return (
      <div className="report-card">
        <div className="mb-2 flex items-center gap-2">
          <img src="/point-of-interest.png" alt="" aria-hidden="true" className="h-5 w-5 object-contain" />
          <h3 className="text-sm font-bold text-slate-900">{vi.amenity.title}</h3>
        </div>
        <ErrorState message={vi.amenity.unavailable} onRetry={onRetry} />
      </div>
    )
  }

  if (data.items.length === 0) {
    return (
      <div className="report-card">
        <div className="mb-2 flex items-center gap-2">
          <img src="/point-of-interest.png" alt="" aria-hidden="true" className="h-5 w-5 object-contain" />
          <h3 className="text-sm font-bold text-slate-900">{vi.amenity.title}</h3>
        </div>
        <p className="rounded-xl bg-slate-50 p-3 text-sm text-slate-500">{vi.amenity.noData}</p>
      </div>
    )
  }

  const filteredItems = selectedCategory === 'all'
    ? data.items
    : data.items.filter((item) => item.category === selectedCategory)

  const scorePct = data.accessScore != null ? Math.min(100, Math.max(0, data.accessScore)) : 0

  return (
    <div className="report-card">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <img src="/point-of-interest.png" alt="" aria-hidden="true" className="h-5 w-5 object-contain" />
          <h3 className="text-sm font-bold text-slate-900">{vi.amenity.title}</h3>
        </div>
        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
          {vi.amenity.count(data.items.length)}
        </span>
      </div>

      {data.accessScore != null && !!data.categoryStats?.length && (
        <div className="mb-3 rounded-xl border border-primary-100 bg-primary-50/50 p-3 text-sm text-slate-800">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-600">{vi.amenity.score}</span>
            <span className="text-lg font-bold text-primary-700">{data.accessScore}/100</span>
          </div>
          <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-white ring-1 ring-inset ring-primary-100">
            <div className="h-full rounded-full bg-primary-600 transition-all" style={{ width: `${scorePct}%` }} />
          </div>

          {/* 6 nhóm tiện ích: bấm để lọc danh sách bên dưới */}
          <div className="mt-3 grid grid-cols-2 gap-1.5">
            {data.categoryStats.map((stat) => {
              const active = selectedCategory === stat.category
              return (
                <button
                  key={stat.category}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedCategory(active ? 'all' : stat.category)}
                  className={`flex items-center gap-2 rounded-lg border p-2 text-left text-xs transition-colors ${
                    active
                      ? 'border-primary-500 bg-white ring-1 ring-primary-500/20'
                      : 'border-slate-200/70 bg-white/90 hover:bg-white'
                  }`}
                >
                  <AmenityIcon category={stat.category} size="md" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-slate-800">{vi.amenity.categories[stat.category]}</p>
                    <p className="truncate text-[11px] text-slate-500">
                      {stat.count > 0 && stat.nearestDistanceM !== null
                        ? `${stat.count} · ${formatDistance(stat.nearestDistanceM)}`
                        : '0 điểm'}
                    </p>
                  </div>
                </button>
              )
            })}
          </div>
        </div>
      )}

      {selectedCategory !== 'all' && (
        <div className="mb-2 flex items-center justify-between text-xs">
          <span className="font-medium text-slate-600">
            Đang lọc: <strong>{vi.amenity.categories[selectedCategory]}</strong>
          </span>
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className="font-semibold text-primary-700 hover:underline"
          >
            {vi.amenity.filterAll}
          </button>
        </div>
      )}

      {filteredItems.length === 0 ? (
        <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-500">{vi.amenity.noCategoryItems}</p>
      ) : (
        <ul className="space-y-1.5">
          {filteredItems.map((item) => (
            <li
              key={item.id}
              className="flex items-center gap-2.5 rounded-xl border border-slate-100 bg-slate-50/60 px-2.5 py-2 text-sm"
            >
              <AmenityIcon category={item.category} size="lg" className="w-5 text-center" />
              <div className="flex-1 min-w-0">
                <span className="block truncate font-medium text-slate-800">
                  {item.name ?? vi.amenity.categories[item.category]}
                </span>
                <span className="block truncate text-xs text-slate-500">
                  {vi.amenity.categories[item.category]}
                  {item.address ? ` · ${item.address}` : ''}
                </span>
              </div>
              <span className="shrink-0 rounded-lg bg-white px-2 py-0.5 font-mono text-xs font-semibold text-slate-700 ring-1 ring-slate-200/70">
                {formatDistance(item.distanceM)}
              </span>
            </li>
          ))}
        </ul>
      )}

      <p className="mt-3 text-[11px] text-slate-400">
        Trong bán kính {(data.radiusM / 1000).toFixed(0)} km · © OpenStreetMap
      </p>
    </div>
  )
}
