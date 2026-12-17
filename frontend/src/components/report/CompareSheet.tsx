import { useState, type ComponentProps, type ReactNode } from 'react'
import { useQueries } from '@tanstack/react-query'
import type { CommuteDestination, TravelMode } from '@/api/types'
import { reportOptions, toReportParams } from '@/hooks/useReport'
import { currentAirQualityOptions } from '@/hooks/useCurrentAirQuality'
import type { SavedHome } from '@/hooks/useSavedHomes'
import useSheetFocus from '@/hooks/useSheetFocus'
import SheetHandle from '@/components/common/SheetHandle'
import { formatDistance, formatDuration, type LatLng } from '@/lib/geo'
import { vi } from '@/lib/i18n'
import HomeIcon from './HomeIcon'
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
  onAddHome: () => void
  onClose: () => void
}

interface CompareMetric {
  label: string
  icon: ComponentProps<typeof HomeIcon>['name']
  cells: { id: string; value: string; loading?: boolean; missing?: boolean; score?: number | null; detail?: ReactNode }[]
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

const labels = vi.compare

function HomeLetter({ index }: { index: number }) {
  return (
    <span aria-hidden="true" className="compare-letter" data-index={index}>{'ABC'[index]}</span>
  )
}

function Retry({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="mt-1 text-xs font-normal text-rose-700">
      {message}{' '}
      <button type="button" className="min-h-8 font-semibold underline" onClick={onRetry}>{labels.retry}</button>
    </div>
  )
}

function MetricRow({ metric, names }: { metric: CompareMetric; names: string[] }) {
  const best = findBestIndices(metric.cells.map(cell => cell.score), metric.prefer)
  return (
    <tr>
      <th scope="row">
        <div className="flex items-start gap-2">
          <HomeIcon name={metric.icon} className="mt-0.5 size-4 shrink-0 text-primary-600" />
          <span>{metric.label}</span>
        </div>
      </th>
      {metric.cells.map((cell, index) => (
        <td key={cell.id} className={best.has(index) ? 'compare-best' : undefined}>
          <div aria-hidden="true" className="compare-mobile-name">
            <HomeLetter index={index} />
            <span>{names[index]}</span>
          </div>
          <div className="min-w-0 tabular-nums">
            <div className="flex flex-wrap items-center gap-1.5">
              {cell.loading ? (
                <span className="rounded-md bg-slate-100 px-1 py-1 text-xs text-slate-600 motion-safe:animate-pulse">{vi.report.loading}</span>
              ) : cell.missing ? (
                <span className="text-[13px] font-normal text-slate-500">{cell.value}</span>
              ) : (
                <span className={metric.icon === 'price' ? 'text-[15px] font-bold text-primary-700' : 'text-sm font-bold text-slate-900'}>
                  {cell.value}
                </span>
              )}
              {best.has(index) && (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold leading-4 text-emerald-900">
                  <HomeIcon name="check" className="size-3" />{labels.bestBadge}
                </span>
              )}
            </div>
            {cell.detail}
          </div>
        </td>
      ))}
    </tr>
  )
}

export default function CompareSheet({ locations, homes, destination, mode, onDestination, onMode, onRemove, onAddHome, onClose }: Props) {
  const { dialogRef, focusTargetRef: closeButtonRef } = useSheetFocus<HTMLButtonElement>(true, false)
  const [expanded, setExpanded] = useState(true)
  const names = locations.map(location => location.label?.trim() || vi.report.coords(location.lat, location.lng))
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
  const reportCell = (index: number, value: string | null) => ({
    loading: reports[index]?.isLoading,
    missing: value === null,
    value: value ?? labels.unavailable,
  })

  const metrics: CompareMetric[] = [{
    label: labels.price,
    icon: 'price',
    cells: locations.map(({ id }, index) => ({
      id,
      value: prices[index] || labels.noPrice,
      missing: !prices[index],
      score: pricesComparable ? parsedPrices[index]?.value : null,
    })),
    prefer: 'lower',
  }]
  if (destination) {
    metrics.push({
      label: labels.travelTime,
      icon: 'route',
      cells: locations.map(({ id }, index) => {
        const route = reports[index]?.data?.commute?.find(entry => entry.mode === mode)
        return {
          id,
          ...reportCell(index, route ? formatDuration(route.durationS) : null),
          score: route ? Math.round(route.durationS / 60) : null,
          detail: route && <p className="mt-1 text-xs text-slate-600">{formatDistance(route.distanceM)}</p>,
        }
      }),
      prefer: 'lower',
    })
  }
  metrics.push(
    {
      label: labels.amenity,
      icon: 'amenities',
      cells: locations.map(({ id }, index) => {
        const amenities = reports[index]?.data?.amenities
        const score = amenities?.accessScore
        return {
          id,
          ...reportCell(index, score == null ? null : `${score}/100`),
          score,
          detail: (
            <>
              {score != null && (
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200" aria-hidden="true">
                  <div className="h-full rounded-full bg-primary-500" style={{ width: `${Math.max(0, Math.min(100, score))}%` }} />
                </div>
              )}
              {!!amenities?.categoryStats?.length && (
                <details className="mt-1 text-xs text-slate-600">
                  <summary className="cursor-pointer py-2 font-medium text-primary-700">{labels.amenityDetails}</summary>
                  <dl className="space-y-2">
                    {amenities.categoryStats.map(stat => (
                      <div key={stat.category}>
                        <dt className="font-medium">{vi.amenity.categories[stat.category]}</dt>
                        <dd>{stat.nearestDistanceM == null ? labels.amenityOutsideRadius : formatDistance(stat.nearestDistanceM)}</dd>
                      </div>
                    ))}
                  </dl>
                </details>
              )}
            </>
          ),
        }
      }),
      prefer: 'higher',
    },
    {
      label: labels.air,
      icon: 'air',
      cells: locations.map(({ id }, index) => {
        const pm25 = reports[index]?.data?.airQuality?.pm25.value
        return {
          id,
          ...reportCell(index, pm25 == null ? null : `${pm25.toFixed(1)} µg/m³`),
          score: pm25 == null ? null : Number(pm25.toFixed(1)),
        }
      }),
      prefer: 'lower',
    },
    {
      label: vi.airQuality.currentTitle,
      icon: 'current',
      cells: locations.map(({ id }, index) => {
        const query = currentAir[index]
        const aqi = query?.data?.aqi
        const time = aqi ? Date.parse(aqi.updatedAt) : NaN
        return {
          id,
          value: aqi ? `${aqi.value} ${vi.airQuality.currentScale}` : labels.unavailable,
          missing: !aqi,
          loading: query?.isLoading,
          detail: (
            <>
              {Number.isFinite(time) && <p className="mt-1 text-xs text-slate-500">{aqiTime.format(time)}</p>}
              {query?.isError && <Retry message={labels.airError} onRetry={() => { void query.refetch() }} />}
            </>
          ),
        }
      }),
      prefer: 'lower',
    },
  )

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
        <div className="flex items-center gap-3 px-4 pb-3.5">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-50 text-primary-600">
            <HomeIcon name="compare" className="size-[22px]" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h2 id="compare-sheet-title" className="text-lg font-bold leading-6 text-slate-900">{labels.title}</h2>
              <span className="rounded-full bg-primary-50 px-2 py-0.5 text-xs font-bold text-primary-700">{locations.length}/3</span>
            </div>
            <p className="mt-0.5 text-xs text-slate-500">{labels.selected(locations.length)}</p>
          </div>
          <button ref={closeButtonRef} type="button" onClick={onClose} className="panel-close" aria-label={vi.report.close}>
            <HomeIcon name="close" className="size-5" />
          </button>
        </div>
      </div>

      <div id="compare-sheet-content" className="panel-body p-3">
        {locations.length < 2 ? <p className="text-sm text-slate-700">{labels.empty}</p> : (
          <>
            <details className="compare-section relative z-20">
              <summary className="compare-summary">
                <HomeIcon name="route" className="size-5 shrink-0 text-primary-600" />
                <span>{labels.commute}</span>
                <span className="ml-auto min-w-0 flex-1 truncate text-right text-xs font-medium text-primary-700">
                  {destination ? `${vi.commute.modes[mode]} · ${destination.label}` : labels.noDestination}
                </span>
                <HomeIcon name="down" className="size-4 shrink-0" />
              </summary>
              <div className="px-3 pb-3">
                <CommuteInput destination={destination} onDestChange={onDestination} onModeChange={onMode} currentMode={mode} />
              </div>
            </details>

            <table className="compare-table" aria-label={labels.title}>
              <thead>
                <tr>
                  <th scope="col">{labels.criteria}</th>
                  {locations.map((location, index) => {
                    const query = reports[index]
                    return (
                      <th scope="col" key={location.id}>
                        <div className="flex items-center gap-2">
                          <HomeLetter index={index} />
                          <span className="compare-name min-w-0 flex-1" title={names[index]}>{names[index]}</span>
                          <button type="button" className="compare-remove"
                            aria-label={`${labels.remove} ${names[index] ?? vi.report.coords(location.lat, location.lng)}`} title={labels.remove}
                            onClick={() => { onRemove(location.id); closeButtonRef.current?.focus() }}>
                            <HomeIcon name="close" />
                          </button>
                        </div>
                        {query?.isError && <Retry message={labels.fetchError} onRetry={() => { void query.refetch() }} />}
                      </th>
                    )
                  })}
                </tr>
              </thead>
              <tbody>
                {metrics.map(metric => <MetricRow key={metric.icon} metric={metric} names={names} />)}
              </tbody>
            </table>

            {destination && <p className="px-1 text-xs text-slate-500">{vi.commute.disclaimer}</p>}
            <details className="compare-section">
              <summary className="compare-summary">
                <HomeIcon name="flood" className="size-5 shrink-0 text-primary-600" />
                <span className="flex-1">{labels.flood}</span>
                <HomeIcon name="down" className="size-4 shrink-0" />
              </summary>
              <div className="px-3 pb-3">
                <dl className="divide-y divide-slate-100 text-[13px] text-slate-800">
                  {locations.map((location, index) => (
                    <div key={location.id} className="flex items-center justify-between gap-3 py-2">
                      <dt className="flex min-w-0 items-center gap-2 [overflow-wrap:anywhere]">
                        <HomeLetter index={index} />{names[index]}
                      </dt>
                      <dd className="max-w-[50%] shrink-0 text-right font-semibold tabular-nums">
                        {reports[index]?.isLoading ? vi.report.loading : reports[index]?.data?.floodRisk
                          ? vi.amenity.count(reports[index].data.floodRisk.nearbyPointsCount) : labels.unavailable}
                      </dd>
                    </div>
                  ))}
                </dl>
                <p className="mt-2 text-xs text-slate-500">{vi.flood.historicalDisclaimer}</p>
              </div>
            </details>
          </>
        )}
      </div>
      {locations.length < 3 && (
        <div className="panel-actions grid-cols-1">
          <button type="button" onClick={onAddHome} className="panel-action panel-action--primary text-sm">
            <HomeIcon name="plus" className="size-[18px]" />{labels.addAnother}
          </button>
        </div>
      )}
    </div>
  )
}
