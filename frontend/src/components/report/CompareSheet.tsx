import { useState, type ReactNode } from 'react'
import { useQueries } from '@tanstack/react-query'
import type { CommuteDestination, LocationReport, TravelMode } from '@/api/types'
import { reportOptions, toReportParams } from '@/hooks/useReport'
import { currentAirQualityOptions } from '@/hooks/useCurrentAirQuality'
import type { SavedHome } from '@/hooks/useSavedHomes'
import useSheetFocus from '@/hooks/useSheetFocus'
import SheetHandle from '@/components/common/SheetHandle'
import { formatDistance, formatDuration, type LatLng } from '@/lib/geo'
import { vi } from '@/lib/i18n'
import TravelModeIcon from '@/components/common/TravelModeIcon'
import CommuteInput from './CommuteInput'

export type SavedLocation = LatLng & { id: string; label: string | null }

interface Props {
  locations: SavedLocation[]
  homes: SavedHome[]
  destination: CommuteDestination | null
  mode: TravelMode
  onDestination: (dest: CommuteDestination | null) => void
  onMode: (mode: TravelMode) => void
  onRemove: (id: string) => void
  onClose: () => void
}

interface CompareMetric {
  label: string
  icon: ReactNode
  cells: { value: string; score?: number | null; detail?: ReactNode }[]
  prefer: 'higher' | 'lower'
}

const aqiTime = new Intl.DateTimeFormat('vi-VN', {
  day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Ho_Chi_Minh',
})

function parseComparablePrice(price: string) {
  const match = /^(?:(bán|thuê)\s+)?(\d+(?:[.,]\d{1,2})?)\s*(nghìn|triệu|tỷ|tỉ)(?:\s*(?:đồng|vnđ))?\s*(\/\s*tháng)?$/u
    .exec(price.trim().toLowerCase())
  if (!match) return null
  const [, transaction, amount, unit, monthly] = match
  if (!amount) return null
  const kind = monthly && transaction !== 'bán' ? 'monthlyRent' : !monthly && transaction === 'bán' ? 'sale' : null
  const value = Math.round(Number(amount.replace(',', '.')) * (unit === 'nghìn' ? 1e3 : unit === 'triệu' ? 1e6 : 1e9))
  return kind && Number.isSafeInteger(value) && value > 0 ? { kind, value } : null
}

function findBestIndices(values: (number | null | undefined)[], prefer: 'higher' | 'lower'): Set<number> {
  const valid = values
    .map((value, index) => ({ value, index }))
    .filter((entry): entry is { value: number; index: number } => typeof entry.value === 'number' && Number.isFinite(entry.value))
  if (valid.length < 2) return new Set()
  const target = prefer === 'higher'
    ? Math.max(...valid.map(entry => entry.value))
    : Math.min(...valid.map(entry => entry.value))
  const winners = valid.filter(entry => entry.value === target).map(entry => entry.index)
  if (winners.length === valid.length) return new Set()
  return new Set(winners)
}

export default function CompareSheet({ locations, homes, destination, mode, onDestination, onMode, onRemove, onClose }: Props) {
  const labels = vi.compare
  const { dialogRef, focusTargetRef: closeButtonRef } = useSheetFocus<HTMLButtonElement>(true, false)
  const [expanded, setExpanded] = useState(false)
  const reports = useQueries({
    queries: locations.map(location => ({
      ...reportOptions(toReportParams(location, destination, mode)),
      enabled: locations.length >= 2,
    })),
  })
  const currentAir = useQueries({
    queries: locations.map(location => currentAirQualityOptions(locations.length >= 2 ? location : null)),
  })
  const prices = locations.map(location => homes.find(home => home.id === location.id)?.price.trim() || '')
  const parsedPrices = prices.map(parseComparablePrice)
  const priceKind = parsedPrices.find(price => price !== null)?.kind
  const pricesComparable = priceKind && prices.every((price, index) => !price || parsedPrices[index]?.kind === priceKind)
  const reportValue = (index: number, read: (report: LocationReport) => string | null | undefined) => {
    const query = reports[index]
    return query?.data ? read(query.data) ?? labels.unavailable
      : query?.isLoading ? vi.report.loading : labels.unavailable
  }

  const metrics: CompareMetric[] = [
    {
      label: labels.price,
      icon: '💰',
      cells: prices.map((price, index) => ({
        value: price || labels.noPrice,
        score: pricesComparable ? parsedPrices[index]?.value : null,
      })),
      prefer: 'lower',
    },
    {
      label: labels.commute,
      icon: <TravelModeIcon mode={mode} size="xs" />,
      cells: reports.map((query, index) => {
        const route = query.data?.commute?.find(entry => entry.mode === mode)
        return {
          value: destination ? reportValue(index, () => route
            ? `${formatDuration(route.durationS)} · ${formatDistance(route.distanceM)}` : null) : '—',
          score: route ? Math.round(route.durationS / 60) : null,
        }
      }),
      prefer: 'lower',
    },
    {
      label: labels.amenity,
      icon: <img src="/point-of-interest.png" alt="" className="h-4 w-4 object-contain" />,
      cells: reports.map((query, index) => {
        const amenities = query.data?.amenities
        const score = amenities?.accessScore
        return {
          value: reportValue(index, () => score == null ? null : `${score}/100`),
          score,
          detail: !!amenities?.categoryStats?.length && (
            <details className="mt-2 text-[11px] font-normal text-slate-600">
              <summary className="cursor-pointer font-medium">{labels.amenityDetails}</summary>
              <dl className="mt-1.5 space-y-1">
                {amenities.categoryStats.map(stat => (
                  <div key={stat.category}>
                    <dt className="inline font-medium">{vi.amenity.categories[stat.category]}</dt>{' '}
                    <dd className="inline">{stat.nearestDistanceM == null
                      ? vi.compare.amenityOutsideRadius : formatDistance(stat.nearestDistanceM)}</dd>
                  </div>
                ))}
              </dl>
            </details>
          ),
        }
      }),
      prefer: 'higher',
    },
    {
      label: labels.air,
      icon: <img src="/atmosphere.png" alt="" className="h-4 w-4 object-contain" />,
      cells: reports.map((query, index) => {
        const pm25 = query.data?.airQuality?.pm25.value
        const aqi = currentAir[index]?.data?.aqi
        const time = aqi ? Date.parse(aqi.updatedAt) : NaN
        return {
          value: reportValue(index, () => pm25 == null ? null : `${pm25.toFixed(1)} µg/m³`),
          score: pm25 == null ? null : Number(pm25.toFixed(1)),
          detail: (
            <div className="mt-2 border-t border-slate-200/80 pt-1.5 text-[11px] font-normal text-slate-600">
              <p>{vi.airQuality.currentTitle}</p>
              <p className="font-medium">{aqi ? `${aqi.value} ${vi.airQuality.currentScale}`
                : currentAir[index]?.isLoading ? vi.report.loading : labels.unavailable}</p>
              {Number.isFinite(time) && <p>{aqiTime.format(time)}</p>}
            </div>
          ),
        }
      }),
      prefer: 'lower',
    },
  ]

  return (
    <div
      ref={dialogRef}
      id="compare-sheet"
      className={`bottom-sheet compare-panel ${expanded ? 'bottom-sheet--expanded' : 'bottom-sheet--collapsed'}`}
      role="dialog"
      aria-labelledby="compare-sheet-title"
      tabIndex={-1}
      onKeyDown={event => {
        if (event.key === 'Escape') {
          event.preventDefault()
          event.stopPropagation()
          onClose()
        }
      }}
    >
      <div className="panel-heading">
        <SheetHandle expanded={expanded} onExpandedChange={setExpanded} controlsId="compare-sheet-content" />
        <div className="flex items-center justify-between gap-2 px-4 pb-3">
          <div>
            <h2 id="compare-sheet-title" className="text-base font-bold text-slate-900">{labels.title}</h2>
            <p className="text-xs text-slate-500">{locations.length}/3 vị trí đã lưu</p>
          </div>
          <button ref={closeButtonRef} type="button" onClick={onClose} className="panel-close">
            <span aria-hidden="true" className="text-base leading-none">×</span>
            <span>{vi.report.close}</span>
          </button>
        </div>
      </div>

      <div id="compare-sheet-content" className="panel-body">
        {locations.length < 2 && (
          <p className="rounded-xl border border-primary-100 bg-primary-50/60 p-3 text-sm text-slate-700">{labels.empty}</p>
        )}

        {locations.length >= 2 && (
          <div className="relative z-10 rounded-2xl border border-slate-200/80 bg-white p-3 shadow-sm">
            <CommuteInput destination={destination} onDestChange={onDestination} onModeChange={onMode} currentMode={mode} />
            {!destination && <p className="mt-2 text-xs text-slate-500">{labels.noDestination}</p>}
          </div>
        )}

        {locations.length > 0 && (
          <div className="overflow-x-auto rounded-2xl border border-slate-200/80 bg-white shadow-sm">
            <table className="w-full border-collapse text-left text-sm" aria-label={labels.title}>
              <thead className="bg-slate-50 align-top">
                <tr className="border-b border-slate-200">
                  <td className="p-2.5" />
                  {locations.map((location, index) => (
                    <th scope="col" key={location.id} className="min-w-32 max-w-56 p-2.5 text-slate-800">
                      <span className="block break-words text-xs font-bold text-slate-900">
                        {location.label ?? labels.location(index + 1)}
                      </span>
                      <span className="mt-0.5 block font-mono text-[11px] font-normal text-slate-400">
                        {vi.report.coords(location.lat, location.lng)}
                      </span>
                      <button
                        type="button"
                        className="mt-1.5 rounded-md bg-slate-200/70 px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-slate-200"
                        aria-label={`${labels.remove} ${location.label ?? labels.location(index + 1)}`}
                        onClick={() => onRemove(location.id)}
                      >
                        {labels.remove}
                      </button>
                      {reports[index]?.isError && (
                        <div className="mt-1 text-xs font-normal text-red-700">
                          {labels.fetchError}{' '}
                          <button type="button" className="underline" onClick={() => { void reports[index]?.refetch() }}>
                            {labels.retry}
                          </button>
                        </div>
                      )}
                    </th>
                  ))}
                </tr>
              </thead>

              {locations.length >= 2 && (
                <tbody>
                  {metrics.map(metric => {
                    const best = findBestIndices(metric.cells.map(cell => cell.score), metric.prefer)
                    return (
                      <tr key={metric.label} className="border-b border-slate-100 last:border-b-0">
                        <th scope="row" className="min-w-28 p-2.5 text-xs font-semibold text-slate-700">
                          <span className="inline-flex items-center gap-1.5">
                            <span aria-hidden="true">{metric.icon}</span>
                            <span>{metric.label}</span>
                          </span>
                        </th>
                        {locations.map((location, index) => {
                          const cell = metric.cells[index]
                          const isBest = best.has(index)
                          return (
                            <td
                              key={location.id}
                              className={`p-2.5 align-top text-xs ${
                                isBest ? 'bg-emerald-50/70 font-semibold text-emerald-900' : 'text-slate-800'
                              }`}
                            >
                              <span>{cell?.value ?? labels.unavailable}</span>
                              {isBest && (
                                <span className="ml-1.5 inline-block rounded-full bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800">
                                  {labels.bestBadge}
                                </span>
                              )}
                              {cell?.detail}
                            </td>
                          )
                        })}
                      </tr>
                    )
                  })}
                </tbody>
              )}
            </table>
          </div>
        )}

        {locations.length >= 2 && destination && (
          <p className="rounded-xl bg-slate-100/80 p-2.5 text-[11px] italic text-slate-600">
            {vi.commute.disclaimer}
          </p>
        )}
        {locations.length >= 2 && (
          <details className="rounded-2xl border border-slate-200 bg-white p-3 text-xs text-slate-700">
            <summary className="cursor-pointer font-semibold">{labels.additional}</summary>
            <h3 className="mt-3 font-medium">{labels.flood}</h3>
            <dl className="mt-1 divide-y divide-slate-100">
              {locations.map((location, index) => (
                <div key={location.id} className="flex items-start justify-between gap-3 py-1.5">
                  <dt className="min-w-0 break-words">{location.label ?? labels.location(index + 1)}</dt>
                  <dd className="shrink-0 tabular-nums">{reportValue(index, report => report.floodRisk
                    ? vi.amenity.count(report.floodRisk.nearbyPointsCount) : null)}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-1 text-[11px] text-slate-500">{vi.flood.historicalDisclaimer}</p>
          </details>
        )}
        {locations.length < 3 && (
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-xl border border-primary-200 bg-primary-50 px-3 py-2.5 text-sm font-semibold text-primary-700 hover:bg-primary-100"
          >
            + {labels.addAnother}
          </button>
        )}
      </div>
    </div>
  )
}
