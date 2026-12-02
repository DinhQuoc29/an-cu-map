import type { FloodModelAssessment } from '@/api/types'
import { vi } from '@/lib/i18n'
import SourceBadge from '@/components/common/SourceBadge'

const labels = vi.floodModel
const time = new Intl.DateTimeFormat('vi-VN', {
  day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Ho_Chi_Minh',
})

function displayTime(timestamp: string) {
  return time.format(new Date(timestamp))
}

export default function FloodModelPanel({ model }: { model: FloodModelAssessment }) {
  const now = Date.now()
  const rain = model.rain && Date.parse(model.rain.validUntil) > now ? model.rain : null
  const alerts = model.alerts.filter(alert => Date.parse(alert.validUntil) > now)
  const forecastEnd = rain ? new Date(Date.parse(rain.windowStart) + 6 * 60 * 60_000) : null

  return (
    <div className="mb-3 space-y-2">
      {alerts.length > 0 && (
        <ul aria-live="polite" className="space-y-2">
          {alerts.map(alert => (
            <li key={alert.type} className="rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-sm text-amber-950">
              <p className="font-semibold">{labels.alertTitles[alert.type]}</p>
              <p className="my-1 text-xs">{labels.alertDescriptions[alert.type]}</p>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <SourceBadge sourceType={alert.sourceType} />
                <span>{labels.validUntil} {displayTime(alert.validUntil)}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
      <div className="rounded-lg border border-gray-200 bg-gray-50 p-2.5 text-sm text-gray-800">
        {rain && model.signalIndex !== null && model.level !== null ? (
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-semibold">{labels.title} · {model.signalIndex}/100</span>
            <span>{labels.levels[model.level]}</span>
            <SourceBadge sourceType="MODELED" />
          </div>
        ) : <p className="font-medium">{vi.flood.insufficient}</p>}
        {!model.terrain && <p className="mt-1 text-xs text-gray-600">{labels.noTerrain}</p>}
        {!rain && <p className="mt-1 text-xs text-gray-600">{labels.noRain}</p>}
        <p className="mt-2 text-xs text-gray-600">{labels.scope}</p>
        <details className="mt-2 text-xs text-gray-700">
          <summary className="cursor-pointer font-medium text-primary-700">{labels.inputs}</summary>
          <ul className="mt-2 space-y-1">
            {rain && forecastEnd && <>
              <li>{labels.past24} · {rain.past24hMm.toLocaleString('vi-VN')} mm</li>
              <li>{labels.next6} ({displayTime(rain.windowStart)} – {time.format(forecastEnd)}) · {rain.forecast6hMm.toLocaleString('vi-VN')} mm</li>
              <li>{labels.peak1} · {rain.forecastPeak1hMm.toLocaleString('vi-VN')} mm</li>
              <li>{labels.refresh} {displayTime(rain.fetchedAt)} · <a className="text-primary-700 underline" href="https://open-meteo.com/en/docs" target="_blank" rel="noopener noreferrer">Open-Meteo</a></li>
            </>}
            {model.terrain && <>
              <li>{model.terrain.relativeLowM > 0 ? labels.relativeLow(model.terrain.relativeLowM) : labels.noRelativeLow}</li>
              <li>{labels.attribution}</li>
              <li>{labels.copernicusNotice}</li>
            </>}
            <li>{labels.historicalDays(model.historicalEventDays)}</li>
          </ul>
        </details>
      </div>
    </div>
  )
}
