import type { ReactNode } from 'react'
import { vi } from '@/lib/i18n'
import type { AirQualityResponse, CurrentAirQuality, DataField } from '@/api/types'
import SourceBadge from '@/components/common/SourceBadge'
import ConfidenceBadge from '@/components/common/ConfidenceBadge'
import LoadingSpinner from '@/components/common/LoadingSpinner'
import ErrorState from '@/components/common/ErrorState'

interface AirQualityCardProps {
  data: AirQualityResponse | null
  isLoading: boolean
  onRetry?: () => void
  current: CurrentAirQuality | null
  isCurrentLoading?: boolean
  onCurrentRetry?: () => void
  temperature?: DataField<number> | null
  isTemperatureLoading?: boolean
  onTemperatureRetry?: () => void
}

const QCVN_ANNUAL_PM25 = 25
const labels = vi.airQuality
const aqiLevels = [
  { max: 50, label: labels.currentLevels.good, tone: 'bg-emerald-100 text-emerald-900' },
  { max: 100, label: labels.currentLevels.moderate, tone: 'bg-yellow-100 text-yellow-900' },
  { max: 150, label: labels.currentLevels.sensitive, tone: 'bg-orange-100 text-orange-900' },
  { max: 200, label: labels.currentLevels.unhealthy, tone: 'bg-red-100 text-red-900' },
  { max: 300, label: labels.currentLevels.veryUnhealthy, tone: 'bg-purple-100 text-purple-900' },
]
const hazardous = { label: labels.currentLevels.hazardous, tone: 'bg-rose-950 text-white' }
const modelTime = new Intl.DateTimeFormat('vi-VN', {
  day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
  timeZone: 'Asia/Ho_Chi_Minh',
})
const shortTime = new Intl.DateTimeFormat('vi-VN', {
  day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit',
  timeZone: 'Asia/Ho_Chi_Minh',
})

interface MetricCardProps {
  title: string
  reading?: { value: string | number; unit: string }
  isLoading?: boolean
  missingMessage?: string
  onRetry?: () => void
  children?: ReactNode
}

function MetricCard({ title, reading, isLoading, missingMessage, onRetry, children }: MetricCardProps) {
  return (
    <section className="flex min-w-0 flex-col rounded-xl border border-slate-200 bg-slate-50 p-3">
      <h4 className="min-h-8 text-xs font-semibold leading-4 text-slate-700">{title}</h4>
      {isLoading ? (
        <LoadingSpinner size="sm" label={vi.report.loading} />
      ) : reading ? (
        <>
          <div className="mt-1 flex flex-wrap items-baseline gap-x-1.5">
            <span className="text-2xl font-bold leading-none tracking-tight tabular-nums text-slate-900">{reading.value}</span>
            <span className="text-xs font-medium text-slate-600">{reading.unit}</span>
          </div>
          {children && <div className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-600">{children}</div>}
        </>
      ) : missingMessage ? (
        <ErrorState message={missingMessage} onRetry={onRetry} />
      ) : (
        <p className="mt-2 text-xs text-slate-600">{vi.report.noData}</p>
      )}
    </section>
  )
}

export default function AirQualityCard({
  data, isLoading, onRetry, current, isCurrentLoading, onCurrentRetry,
  temperature, isTemperatureLoading, onTemperatureRetry,
}: AirQualityCardProps) {
  const aqi = current?.aqi
  const pm10 = current?.pm10
  const pm25 = data?.pm25
  const currentSource = aqi ?? pm10
  const aqiLevel = aqi ? aqiLevels.find(level => aqi.value <= level.max) ?? hazardous : null

  return (
    <div className="report-card">
      <div className="mb-3 flex items-center gap-2">
        <img src="/atmosphere.png" alt="" aria-hidden="true" className="h-5 w-5 object-contain" />
        <h3 className="text-sm font-bold text-slate-900">{labels.title}</h3>
      </div>

      <div className="grid auto-rows-fr grid-cols-2 gap-2.5">
        <MetricCard
          title={labels.currentTitle}
          reading={aqi ? { value: aqi.value, unit: labels.currentScale } : undefined}
          isLoading={isCurrentLoading}
          missingMessage={currentSource ? undefined : labels.currentUnavailable}
          onRetry={onCurrentRetry}
        >
          {aqiLevel && (
            <span className={`inline-block rounded-md px-2 py-1 font-semibold leading-tight ${aqiLevel.tone}`}>{aqiLevel.label}</span>
          )}
          <p>{labels.aqiDescription}</p>
        </MetricCard>

        <MetricCard
          title={labels.pm10Title}
          reading={pm10 ? { value: pm10.value.toFixed(1), unit: pm10.unit } : undefined}
          isLoading={isCurrentLoading}
        >
          <p>{labels.pm10Description}</p>
        </MetricCard>

        <MetricCard
          title={labels.annualMean}
          reading={pm25 ? { value: pm25.value.toFixed(1), unit: pm25.unit } : undefined}
          isLoading={isLoading}
          missingMessage={labels.annualUnavailable}
          onRetry={onRetry}
        >
          {pm25 && (
            <>
              <div className="flex flex-wrap gap-1">
                <SourceBadge sourceType={pm25.sourceType} />
                <ConfidenceBadge confidence={pm25.confidence} />
              </div>
              <p>
                {pm25.value > QCVN_ANNUAL_PM25
                  ? labels.aboveQcvn((pm25.value / QCVN_ANNUAL_PM25).toFixed(1))
                  : labels.withinQcvn}
              </p>
              <p>{labels.referenceNote}</p>
            </>
          )}
        </MetricCard>

        <MetricCard
          title={labels.currentTemperature}
          reading={temperature ? { value: temperature.value.toFixed(1), unit: temperature.unit } : undefined}
          isLoading={isTemperatureLoading}
          missingMessage={labels.temperatureUnavailable}
          onRetry={onTemperatureRetry}
        >
          {temperature && (
            <>
              <time className="block" dateTime={temperature.updatedAt}>{shortTime.format(new Date(temperature.updatedAt))}</time>
            </>
          )}
        </MetricCard>
      </div>

      {currentSource && !isCurrentLoading && (
        <p className="mt-2.5 text-xs leading-relaxed text-slate-600">
          {labels.currentTime}{' '}
          <time className="font-medium text-slate-700" dateTime={currentSource.updatedAt}>
            {modelTime.format(new Date(currentSource.updatedAt))} (GMT+7)
          </time>
        </p>
      )}
    </div>
  )
}
