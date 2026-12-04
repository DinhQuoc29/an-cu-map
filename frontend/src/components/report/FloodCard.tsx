import { vi } from '@/lib/i18n'
import type { FloodRiskResponse } from '@/api/types'
import LoadingSpinner from '@/components/common/LoadingSpinner'
import SourceBadge from '@/components/common/SourceBadge'
import ConfidenceBadge from '@/components/common/ConfidenceBadge'
import FloodModelPanel from './FloodModelPanel'
import ErrorState from '@/components/common/ErrorState'

interface FloodCardProps {
  data: FloodRiskResponse | null
  isLoading: boolean
  isError?: boolean
  onRetry?: () => void
}

export default function FloodCard({ data, isLoading, isError = false, onRetry }: FloodCardProps) {
  return (
    <div className="report-card">
      <div className="mb-3 flex items-center gap-2">
        <span aria-hidden="true" className="text-base">🌊</span>
        <h3 className="text-sm font-bold text-slate-900">{vi.flood.title}</h3>
      </div>

      {isLoading ? (
        <LoadingSpinner size="sm" label={vi.report.loading} />
      ) : isError && !data ? (
        <ErrorState message={vi.flood.unavailable} onRetry={onRetry} />
      ) : (
        <>
          {data?.model ? (
            <FloodModelPanel model={data.model} />
          ) : (
            <p className="mb-3 rounded-xl bg-slate-50 p-3 text-sm font-medium text-slate-700">{vi.flood.insufficient}</p>
          )}

          {data && data.evidence.length > 0 ? (
            <div className="mt-3 border-t border-slate-100 pt-3">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-slate-700">
                  {vi.flood.evidenceCount(data.nearbyPointsCount, data.radiusM)}
                </p>
                <div className="flex gap-1">
                  <SourceBadge sourceType="HISTORICAL" />
                  <ConfidenceBadge confidence={null} />
                </div>
              </div>
              <ul className="max-h-64 space-y-2 overflow-y-auto text-xs text-slate-600">
                {data.evidence.map((item) => (
                  <li key={item.id} className="rounded-xl border border-amber-200/70 bg-amber-50/40 p-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-semibold text-slate-900">{item.locationLabel}</p>
                      {item.depthCm !== null && (
                        <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 font-semibold text-amber-900">
                          {vi.flood.reportedDepth}: {item.depthCm} cm
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-slate-600">
                      <span className="font-medium">{item.eventDate}</span> · {item.sourceName}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
                      {item.locationPrecisionM !== null ? (
                        <span className="text-[11px] text-slate-500">
                          {vi.flood.approximate} (~{item.locationPrecisionM} m)
                        </span>
                      ) : <span />}
                      {/^https?:\/\//.test(item.sourceUrl) && (
                        <a
                          href={item.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center rounded-md bg-white px-2 py-0.5 font-medium text-primary-700 ring-1 ring-primary-200 hover:bg-primary-50"
                        >
                          {vi.flood.sourceLink}
                        </a>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="mt-2 rounded-xl bg-slate-50 p-2.5 text-xs text-slate-500">{vi.flood.noEvidence}</p>
          )}

          <div className="mt-3 space-y-1 rounded-xl bg-slate-50 p-2.5 text-[11px] leading-relaxed text-slate-500">
            <p className="italic">{vi.flood.historicalDisclaimer}</p>
            <p className="italic">{vi.flood.datasetCoverageDisclaimer}</p>
          </div>
        </>
      )}
    </div>
  )
}
