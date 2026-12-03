import { useState } from 'react'
import { useQueries } from '@tanstack/react-query'
import type { CommuteDestination, LocationReport, TravelMode } from '@/api/types'
import { reportOptions, toReportParams } from '@/hooks/useReport'
import useSheetFocus from '@/hooks/useSheetFocus'
import SheetHandle from '@/components/common/SheetHandle'
import { formatDistance, formatDuration, type LatLng } from '@/lib/geo'
import { vi } from '@/lib/i18n'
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

function commuteValue(report: LocationReport) {
  const route = report.commute?.[0]
  return route ? `${formatDuration(route.durationS)} · ${formatDistance(route.distanceM)}` : null
}

export default function CompareSheet({ locations, destination, mode, onDestination, onMode, onRemove, onClose }: Props) {
  const labels = vi.compare
  const { dialogRef, focusTargetRef: closeButtonRef } = useSheetFocus<HTMLButtonElement>(true, false)
  const [expanded, setExpanded] = useState(false)
  const reports = useQueries({ queries: locations.map(location => ({
    ...reportOptions(toReportParams(location, destination, mode)), enabled: locations.length >= 2,
  })) })
  const metrics: { label: string; value: (report: LocationReport) => number | string | null | undefined }[] = [
    { label: labels.amenity, value: report => report.amenities?.accessScore },
    { label: labels.air, value: report => report.airQuality?.pm25.value.toFixed(1) },
    { label: labels.flood, value: report => report.floodRisk?.nearbyPointsCount },
  ]
  if (destination) metrics.push({ label: labels.commute, value: commuteValue })

  return (
    <div ref={dialogRef} id="compare-sheet"
      className={`bottom-sheet compare-panel ${expanded ? 'bottom-sheet--expanded' : 'bottom-sheet--collapsed'}`}
      role="dialog" aria-labelledby="compare-sheet-title" tabIndex={-1}
      onKeyDown={event => {
        if (event.key === 'Escape') {
          event.preventDefault()
          event.stopPropagation()
          onClose()
        }
      }}>
      <div className="panel-heading">
      <SheetHandle expanded={expanded} onExpandedChange={setExpanded} controlsId="compare-sheet-content" />

      <div className="flex items-center justify-between gap-2 px-4 pb-3">
        <h2 id="compare-sheet-title" className="font-bold text-gray-900">{labels.title}</h2>
        <button ref={closeButtonRef} type="button" onClick={onClose} className="panel-close">{vi.report.close}</button>
      </div>
      </div>
      <div id="compare-sheet-content" className="panel-body">
      {locations.length < 2 && (
        <p className="mb-3 text-sm text-gray-700">{labels.empty}</p>
      )}
      {locations.length >= 2 && (
        <div className="relative z-10 mb-3 rounded-lg border border-gray-200 p-2">
          <CommuteInput destination={destination} onDestChange={onDestination} onModeChange={onMode} currentMode={mode} />
          {!destination && <p className="mt-2 text-xs text-gray-500">{labels.noDestination}</p>}
        </div>
      )}
      {locations.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm" aria-label={labels.title}>
            <thead className="bg-gray-50 align-top">
              <tr>
                <td className="p-2" />
                {locations.map((location, index) => (
                  <th scope="col" key={location.id} className="min-w-32 max-w-56 p-2 text-gray-800">
                    <span className="block break-words">{location.label ?? labels.location(index + 1)}</span>
                    <span className="block text-xs font-normal text-gray-500">{vi.report.coords(location.lat, location.lng)}</span>
                    <button type="button" className="mt-1 text-xs font-normal text-primary-700 underline"
                      aria-label={`${labels.remove} ${location.label ?? labels.location(index + 1)}`}
                      onClick={() => onRemove(location.id)}>{labels.remove}</button>
                    {reports[index]?.isError && (
                      <div className="mt-1 text-xs font-normal text-red-700">
                        {labels.fetchError}{' '}
                        <button type="button" className="underline" onClick={() => { void reports[index]?.refetch() }}>{labels.retry}</button>
                      </div>
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            {locations.length >= 2 && (
              <tbody>
                {metrics.map(metric => (
                  <tr key={metric.label} className="border-b border-gray-100">
                    <th scope="row" className="min-w-28 p-2 text-xs font-medium text-gray-700">{metric.label}</th>
                    {locations.map((location, index) => {
                      const query = reports[index]
                      return <td className="p-2 text-gray-800" key={location.id}>
                        {query?.data ? metric.value(query.data) ?? labels.unavailable
                          : query?.isLoading ? vi.report.loading : labels.unavailable}
                      </td>
                    })}
                  </tr>
                ))}
              </tbody>
            )}
          </table>
        </div>
      )}
      {locations.length >= 2 && <p className="mt-3 text-xs text-gray-600">{vi.flood.historicalDisclaimer} {destination && vi.commute.disclaimer}</p>}
      {locations.length < 3 && <button type="button" onClick={onClose} className="mt-3 rounded-lg bg-primary-50 px-3 py-2 text-sm font-medium text-primary-700">{labels.addAnother}</button>}
      </div>
    </div>
  )
}
