import type { FloodModelAssessment } from '@/api/types'
import { vi } from '@/lib/i18n'
import SourceBadge from '@/components/common/SourceBadge'

type FloodSignalLevel = NonNullable<FloodModelAssessment['level']>

const labels = vi.floodModel
const time = new Intl.DateTimeFormat('vi-VN', {
  day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Ho_Chi_Minh',
})

const LEVEL_STYLES: Record<FloodSignalLevel, { badge: string; bar: string; card: string }> = {
  LOW_SIGNAL: {
    badge: 'bg-emerald-100 text-emerald-800',
    bar: 'bg-emerald-500',
    card: 'border-emerald-200/80 bg-emerald-50/40',
  },
  WATCH: {
    badge: 'bg-amber-100 text-amber-800',
    bar: 'bg-amber-500',
    card: 'border-amber-200/80 bg-amber-50/40',
  },
  ELEVATED: {
    badge: 'bg-rose-100 text-rose-800',
    bar: 'bg-rose-500',
    card: 'border-rose-200/80 bg-rose-50/40',
  },
}

function displayTime(timestamp: string) {
  return time.format(new Date(timestamp))
}

export default function FloodModelPanel({ model }: { model: FloodModelAssessment }) {
  const now = Date.now()
  const rain = model.rain && Date.parse(model.rain.validUntil) > now ? model.rain : null
  const alerts = model.alerts.filter(alert => Date.parse(alert.validUntil) > now)
  const forecastEnd = rain ? new Date(Date.parse(rain.windowStart) + 6 * 60 * 60_000) : null
  const levelStyle = model.level ? LEVEL_STYLES[model.level] : null
  const scorePct = model.signalIndex !== null ? Math.min(100, Math.max(0, model.signalIndex)) : 0

  return (
    <div className="mb-3 space-y-2.5">
      {alerts.length > 0 && (
        <ul aria-live="polite" className="space-y-2">
          {alerts.map(alert => {
            const isCommunity = alert.type === 'COMMUNITY_VERIFIED'
            return (
              <li
                key={alert.type}
                className={`rounded-xl border p-3 text-sm ${
                  isCommunity
                    ? 'border-cyan-200 bg-cyan-50 text-cyan-950'
                    : 'border-amber-200 bg-amber-50 text-amber-950'
                }`}
              >
                <div className="flex items-start gap-2">
                  <span aria-hidden="true" className="text-base leading-none">
                    {isCommunity ? '🌊' : '⚠️'}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold leading-snug">{labels.alertTitles[alert.type]}</p>
                    <p className="mt-1 text-xs opacity-90">{labels.alertDescriptions[alert.type]}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                      <SourceBadge sourceType={alert.sourceType} />
                      <span className="opacity-80">{labels.validUntil} {displayTime(alert.validUntil)}</span>
                    </div>
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      <div className={`rounded-xl border p-3 text-sm text-slate-800 ${levelStyle ? levelStyle.card : 'border-slate-200 bg-slate-50'}`}>
        {rain && model.signalIndex !== null && model.level !== null && levelStyle ? (
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-medium text-slate-500">{labels.title}</p>
                <p className="text-lg font-bold text-slate-900">{model.signalIndex}/100</p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${levelStyle.badge}`}>
                  {labels.levels[model.level]}
                </span>
                <SourceBadge sourceType="MODELED" />
              </div>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/80 ring-1 ring-inset ring-slate-200/70">
              <div
                className={`h-full rounded-full transition-all ${levelStyle.bar}`}
                style={{ width: `${scorePct}%` }}
              />
            </div>
          </div>
        ) : (
          <p className="font-medium text-slate-700">{labels.unavailable}</p>
        )}

        {/* Tóm tắt nhanh các yếu tố đầu vào */}
        <div className="mt-3 grid grid-cols-3 gap-1.5">
          <div className="rounded-lg bg-white/90 p-2 ring-1 ring-slate-200/60">
            <p className="text-[11px] text-slate-500">{labels.rainSummary}</p>
            <p className="mt-0.5 text-xs font-semibold text-slate-800">
              {rain
                ? `${rain.past24hMm.toLocaleString('vi-VN')} / +${rain.forecast6hMm.toLocaleString('vi-VN')} mm`
                : '—'}
            </p>
          </div>
          <div className="rounded-lg bg-white/90 p-2 ring-1 ring-slate-200/60">
            <p className="text-[11px] text-slate-500">{labels.terrainSummary}</p>
            <p className="mt-0.5 text-xs font-semibold text-slate-800">
              {model.terrain
                ? model.terrain.relativeLowM > 0
                  ? labels.terrainLower(model.terrain.relativeLowM)
                  : labels.terrainLevelOrHigher
                : '—'}
            </p>
          </div>
          <div className="rounded-lg bg-white/90 p-2 ring-1 ring-slate-200/60">
            <p className="text-[11px] text-slate-500">{labels.historySummary}</p>
            <p className="mt-0.5 text-xs font-semibold text-slate-800">
              {model.historicalEventDays} ngày
            </p>
          </div>
        </div>

        {!model.terrain && <p className="mt-2 text-xs text-slate-600">{labels.noTerrain}</p>}
        {!rain && <p className="mt-2 text-xs text-slate-600">{labels.noRain}</p>}
        <p className="mt-2.5 text-xs leading-relaxed text-slate-600">{labels.scope}</p>

        <details className="mt-2 rounded-lg bg-white/70 p-2 text-xs text-slate-700">
          <summary className="cursor-pointer font-medium text-primary-700">{labels.inputs}</summary>
          <ul className="mt-2 space-y-1.5 border-t border-slate-200/60 pt-2">
            {rain && forecastEnd && (
              <>
                <li>{labels.past24} · <strong>{rain.past24hMm.toLocaleString('vi-VN')} mm</strong></li>
                <li>{labels.next6} ({displayTime(rain.windowStart)} – {time.format(forecastEnd)}) · <strong>{rain.forecast6hMm.toLocaleString('vi-VN')} mm</strong></li>
                <li>{labels.peak1} · <strong>{rain.forecastPeak1hMm.toLocaleString('vi-VN')} mm</strong></li>
                <li>{labels.refresh} {displayTime(rain.fetchedAt)} · <a className="text-primary-700 underline" href="https://open-meteo.com/en/docs" target="_blank" rel="noopener noreferrer">Open-Meteo</a></li>
              </>
            )}
            {model.terrain && (
              <>
                <li>{model.terrain.relativeLowM > 0 ? labels.relativeLow(model.terrain.relativeLowM) : labels.noRelativeLow}</li>
                <li className="text-[11px] text-slate-500">{labels.attribution}</li>
                <li className="text-[11px] text-slate-500">{labels.copernicusNotice}</li>
              </>
            )}
            <li>{labels.historicalDays(model.historicalEventDays)}</li>
          </ul>
        </details>
      </div>
    </div>
  )
}
