import { vi } from '@/lib/i18n'
import type { AirQualityResponse } from '@/api/types'
import SourceBadge from '@/components/common/SourceBadge'
import ConfidenceBadge from '@/components/common/ConfidenceBadge'
import LoadingSpinner from '@/components/common/LoadingSpinner'
import ErrorState from '@/components/common/ErrorState'

interface AirQualityCardProps {
  data: AirQualityResponse | null
  isLoading: boolean
  onRetry?: () => void
}

const QCVN_ANNUAL_PM25 = 25

export default function AirQualityCard({ data, isLoading, onRetry }: AirQualityCardProps) {
  const coveragePct = data?.expectedHours
    ? Math.min(100, Math.max(0, ((data.validHours ?? 0) / data.expectedHours) * 100))
    : null

  return (
    <div className="report-card">
      <div className="mb-3 flex items-center gap-2">
        <span aria-hidden="true" className="text-base">🍃</span>
        <h3 className="text-sm font-bold text-slate-900">{vi.airQuality.title}</h3>
      </div>

      {isLoading ? (
        <LoadingSpinner size="sm" label={vi.report.loading} />
      ) : !data ? (
        <ErrorState message={vi.airQuality.unavailable} onRetry={onRetry} />
      ) : (
        <div className="space-y-3">
          {/* Chỉ số chính PM2.5 */}
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="text-xs font-medium text-slate-500">{vi.airQuality.annualMean}</p>
                <div className="mt-1 flex items-baseline gap-1.5">
                  <span className="text-2xl font-bold tracking-tight text-slate-900">
                    {data.pm25.value.toFixed(1)}
                  </span>
                  <span className="text-xs font-medium text-slate-500">{vi.airQuality.unit}</span>
                </div>
              </div>
              <div className="flex flex-wrap gap-1">
                <SourceBadge sourceType={data.pm25.sourceType} />
                <ConfidenceBadge confidence={data.pm25.confidence} />
              </div>
            </div>

            <p className="mt-2 rounded-lg bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 ring-1 ring-slate-200/70">
              {data.pm25.value > QCVN_ANNUAL_PM25
                ? vi.airQuality.aboveQcvn((data.pm25.value / QCVN_ANNUAL_PM25).toFixed(1))
                : vi.airQuality.withinQcvn}
            </p>
            <p className="mt-1.5 text-[11px] text-slate-500">{vi.airQuality.referenceNote}</p>
          </div>

          {/* Thông tin kỳ dữ liệu & độ phủ */}
          {(data.periodStart && data.periodEnd) || coveragePct !== null ? (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {data.periodStart && data.periodEnd && (
                <div className="rounded-xl border border-slate-100 bg-slate-50/60 p-2.5">
                  <p className="text-[11px] text-slate-500">{vi.airQuality.periodLabel}</p>
                  <p className="mt-0.5 text-xs font-semibold text-slate-800">
                    {data.periodStart} – {data.periodEnd}
                  </p>
                </div>
              )}
              {!!data.expectedHours && coveragePct !== null && (
                <div className="rounded-xl border border-slate-100 bg-slate-50/60 p-2.5">
                  <p className="text-[11px] text-slate-500">{vi.airQuality.coverageLabel}</p>
                  <p className="mt-0.5 text-xs font-semibold text-slate-800">
                    {vi.airQuality.coverage(data.validHours ?? 0, data.expectedHours)}
                  </p>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                    <div className="h-full rounded-full bg-primary-500" style={{ width: `${coveragePct}%` }} />
                  </div>
                </div>
              )}
            </div>
          ) : null}

          {/* Nguồn & lưu ý */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <span>{data.pm25.sourceName}</span>
            <a
              className="font-medium text-primary-700 underline"
              href="https://open-meteo.com/en/docs/air-quality-api"
              target="_blank"
              rel="noopener noreferrer"
            >
              Open-Meteo / CAMS
            </a>
          </div>
          <p className="rounded-xl bg-slate-50 p-2.5 text-[11px] italic leading-relaxed text-slate-500">
            {vi.airQuality.disclaimer}
          </p>
        </div>
      )}
    </div>
  )
}
