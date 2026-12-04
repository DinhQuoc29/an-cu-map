import { useState, type ReactNode } from 'react'
import { useQueries } from '@tanstack/react-query'
import type { CommuteDestination, LocationReport, TravelMode } from '@/api/types'
import { reportOptions, toReportParams } from '@/hooks/useReport'
import useSheetFocus from '@/hooks/useSheetFocus'
import SheetHandle from '@/components/common/SheetHandle'
import { formatDistance, formatDuration, type LatLng } from '@/lib/geo'
import { vi } from '@/lib/i18n'
import TravelModeIcon from '@/components/common/TravelModeIcon'
import CommuteInput from './CommuteInput'

export type SavedLocation = LatLng & { id: string; label: string | null }

interface Props {
  locations: SavedLocation[]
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
  numeric: (report: LocationReport) => number | null | undefined
  display: (report: LocationReport) => string | null
  prefer: 'higher' | 'lower'
}

function commuteValue(report: LocationReport) {
  const route = report.commute?.[0]
  return route ? `${formatDuration(route.durationS)} · ${formatDistance(route.distanceM)}` : null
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

export default function CompareSheet({ locations, destination, mode, onDestination, onMode, onRemove, onClose }: Props) {
  const labels = vi.compare
  const { dialogRef, focusTargetRef: closeButtonRef } = useSheetFocus<HTMLButtonElement>(true, false)
  const [expanded, setExpanded] = useState(false)
  const reports = useQueries({
    queries: locations.map(location => ({
      ...reportOptions(toReportParams(location, destination, mode)),
      enabled: locations.length >= 2,
    })),
  })

  const metrics: CompareMetric[] = [
    {
      label: labels.amenity,
      icon: '📍',
      numeric: report => report.amenities?.accessScore,
      display: report => (report.amenities?.accessScore != null ? `${report.amenities.accessScore}/100` : null),
      prefer: 'higher',
    },
    {
      label: labels.air,
      icon: '🍃',
      numeric: report => report.airQuality?.pm25.value,
      display: report => (report.airQuality ? `${report.airQuality.pm25.value.toFixed(1)} µg/m³` : null),
      prefer: 'lower',
    },
    {
      label: labels.flood,
      icon: '🌊',
      numeric: report => report.floodRisk?.nearbyPointsCount,
      display: report => (report.floodRisk ? `${report.floodRisk.nearbyPointsCount} điểm` : null),
      prefer: 'lower',
    },
  ]
  if (destination) {
    metrics.push({
      label: labels.commute,
      icon: <TravelModeIcon mode={mode} size="xs" />,
      numeric: report => report.commute?.[0]?.durationS,
      display: commuteValue,
      prefer: 'lower',
    })
  }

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
                      <span className="inline-flex items-center rounded-md bg-primary-100 px-1.5 py-0.5 text-[10px] font-bold text-primary-800">
                        #{index + 1}
                      </span>
                      <span className="mt-1 block break-words text-xs font-bold text-slate-900">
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
                    const best = findBestIndices(
                      reports.map(query => (query.data ? metric.numeric(query.data) : null)),
                      metric.prefer,
                    )
                    return (
                      <tr key={metric.label} className="border-b border-slate-100 last:border-b-0">
                        <th scope="row" className="min-w-28 p-2.5 text-xs font-semibold text-slate-700">
                          <span className="inline-flex items-center gap-1.5">
                            <span aria-hidden="true">{metric.icon}</span>
                            <span>{metric.label}</span>
                          </span>
                        </th>
                        {locations.map((location, index) => {
                          const query = reports[index]
                          const isBest = best.has(index)
                          const valueText = query?.data
                            ? metric.display(query.data) ?? labels.unavailable
                            : query?.isLoading
                              ? vi.report.loading
                              : labels.unavailable
                          return (
                            <td
                              key={location.id}
                              className={`p-2.5 text-xs ${
                                isBest ? 'bg-emerald-50/70 font-semibold text-emerald-900' : 'text-slate-800'
                              }`}
                            >
                              <span>{valueText}</span>
                              {isBest && (
                                <span className="ml-1.5 inline-block rounded-full bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800">
                                  {labels.bestBadge}
                                </span>
                              )}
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

        {locations.length >= 2 && (
          <p className="rounded-xl bg-slate-100/80 p-2.5 text-[11px] italic text-slate-600">
            {vi.flood.historicalDisclaimer} {destination && vi.commute.disclaimer}
          </p>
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
