import { useState, type ReactNode } from 'react'
import { formatDuration, isInsideHanoi, type LatLng } from '@/lib/geo'
import type { CommuteDestination, FloodRiskResponse, TravelMode } from '@/api/types'
import { vi } from '@/lib/i18n'
import useSheetFocus from '@/hooks/useSheetFocus'
import SheetHandle from '@/components/common/SheetHandle'
import TravelModeIcon from '@/components/common/TravelModeIcon'
import { toReportParams, useReport } from '@/hooks/useReport'
import { useFloodAssessment } from '@/hooks/useFloodAssessment'
import { useCurrentAirQuality } from '@/hooks/useCurrentAirQuality'
import { useCurrentTemperature } from '@/hooks/useCurrentTemperature'
import FloodCard from './FloodCard'
import AirQualityCard from './AirQualityCard'
import CommuteCard from './CommuteCard'
import AmenityCard from './AmenityCard'
import CardErrorBoundary from '@/components/common/CardErrorBoundary'
import CommunityFloodCard from './CommunityFloodCard'

interface Props {
  location: LatLng | null
  locationLabel?: string | null
  isOpen: boolean
  onClose: () => void
  destination: CommuteDestination | null
  mode: TravelMode
  onDestination: (destination: CommuteDestination | null) => void
  onMode: (mode: TravelMode) => void
  onAddLocation: () => void
  onShowIsochrone: () => void
  onOpenCompare?: () => void
  savedCount?: number
  comparisonState: 'available' | 'saved' | 'full'
  onSaveHome?: () => void
  isHomeSaved?: boolean
}

type SectionKey = 'flood' | 'amenities' | 'commute' | 'air'

function floodSummaryText(floodData: FloodRiskResponse | null): string {
  if (!floodData) return '…'
  if (floodData.nearbyPointsCount > 0) {
    return `${floodData.nearbyPointsCount} điểm`
  }
  return 'Xem chi tiết'
}

export default function ReportSheet({
  location,
  locationLabel,
  isOpen,
  onClose,
  destination,
  mode,
  onDestination,
  onMode,
  onAddLocation,
  onShowIsochrone,
  onOpenCompare,
  savedCount = 0,
  comparisonState,
  onSaveHome,
  isHomeSaved,
}: Props) {
  const { data, isError, isFetching, refetch } = useReport(isOpen && location ? toReportParams(location, destination, mode) : null)
  const flood = useFloodAssessment(isOpen ? location : null)
  const currentQuery = useCurrentAirQuality(isOpen ? location : null)
  const current = currentQuery.isError ? null : currentQuery.data
  const temperatureQuery = useCurrentTemperature(isOpen ? location : null)
  const { dialogRef, focusTargetRef } = useSheetFocus<HTMLButtonElement>(isOpen && !!location, false)
  const [expanded, setExpanded] = useState(false)
  const [section, setSection] = useState<SectionKey>('flood')
  const [copied, setCopied] = useState(false)

  if (!isOpen || !location) return null
  const floodData = flood.data ?? data?.floodRisk ?? null
  const retry = () => { void refetch() }
  const coordsText = vi.report.coords(location.lat, location.lng)

  const handleCopyCoords = () => {
    const clipboard = (navigator as { clipboard?: Clipboard }).clipboard
    if (!clipboard) return
    void clipboard.writeText(coordsText).then(() => {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    })
  }

  const tabs: { key: SectionKey; label: ReactNode; summary: string }[] = [
    {
      key: 'flood',
      label: vi.report.sections.flood,
      summary: floodSummaryText(floodData),
    },
    {
      key: 'amenities',
      label: vi.report.sections.amenities,
      summary: data?.amenities?.accessScore != null
        ? `${data.amenities.accessScore}/100`
        : data?.amenities
          ? `${data.amenities.items.length} điểm`
          : '…',
    },
    {
      key: 'commute',
      label: (
        <span className="inline-flex items-center gap-1">
          <TravelModeIcon mode={mode} size="xs" />
          <span>{vi.report.sections.commute}</span>
        </span>
      ),
      summary: destination
        ? data?.commute?.[0]
          ? formatDuration(data.commute[0].durationS)
          : isFetching
            ? '…'
            : 'Chưa rõ'
        : 'Đặt điểm đến',
    },
    {
      key: 'air',
      label: vi.report.sections.air,
      summary: current?.aqi
        ? `${current.aqi.value} ${vi.airQuality.currentScale}`
        : data?.airQuality ? `${data.airQuality.pm25.value.toFixed(1)} µg/m³` : '…',
    },
  ]

  return (
    <section
      ref={dialogRef}
      id="report-sheet"
      className={`bottom-sheet ${expanded ? 'bottom-sheet--expanded' : 'bottom-sheet--collapsed'}`}
      role="dialog"
      aria-labelledby="report-sheet-title"
      tabIndex={-1}
      onKeyDown={event => {
        if (event.key === 'Escape') {
          event.stopPropagation()
          onClose()
        }
      }}
    >
      <div className="panel-heading">
        <SheetHandle expanded={expanded} onExpandedChange={setExpanded} controlsId="report-sheet-content" />
        <div className="flex items-start justify-between gap-3 px-4 pb-2.5">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center rounded-md bg-primary-50 px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-primary-700">
                {vi.app.name}
              </span>
              <span className="text-xs text-slate-400">{vi.app.tagline}</span>
            </div>
            <h2 id="report-sheet-title" className="mt-1 text-base font-bold text-slate-900 line-clamp-2" title={locationLabel ?? vi.report.title}>
              {locationLabel ?? vi.report.title}
            </h2>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs text-slate-500">{coordsText}</span>
              <button
                type="button"
                onClick={handleCopyCoords}
                className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600 transition-colors hover:bg-slate-200"
              >
                {copied ? vi.report.copiedCoords : vi.report.copyCoords}
              </button>
              {onSaveHome && isInsideHanoi(location) && (
                <button type="button" onClick={onSaveHome} className="rounded-md bg-primary-50 px-2 py-1 text-xs font-semibold text-primary-700">
                  {isHomeSaved ? vi.homes.edit : vi.homes.saveLocation}
                </button>
              )}
            </div>
          </div>
          <button ref={focusTargetRef} type="button" onClick={onClose} className="panel-close" aria-label={vi.report.close}>
            <span aria-hidden="true" className="text-base leading-none">×</span>
            <span>{vi.report.close}</span>
          </button>
        </div>

        <nav className="report-tabs" aria-label={vi.report.sectionsLabel}>
          {tabs.map(tab => {
            const active = section === tab.key
            return (
              <button
                type="button"
                key={tab.key}
                aria-pressed={active}
                onClick={() => setSection(tab.key)}
                className={`report-tab flex flex-col items-center justify-center gap-0.5 ${active ? 'report-tab--active' : ''}`}
              >
                <span>{tab.label}</span>
                <span className={`text-[10px] font-normal ${active ? 'text-primary-600' : 'text-slate-400'}`}>
                  {tab.summary}
                </span>
              </button>
            )
          })}
        </nav>
      </div>

      <div id="report-sheet-content" className="panel-body" key={section}>
        {section === 'flood' && (
          <>
            <CardErrorBoundary label={vi.flood.title}>
              <FloodCard
                data={floodData}
                isLoading={!floodData && (isFetching || flood.isFetching)}
                isError={!floodData && (flood.isError || (isError && !data))}
                onRetry={() => { void flood.refetch(); retry() }}
              />
            </CardErrorBoundary>
            <CardErrorBoundary label={vi.communityFlood.title}>
              <CommunityFloodCard key={`${location.lat},${location.lng}`} location={location} />
            </CardErrorBoundary>
          </>
        )}
        {section === 'amenities' && (
          <CardErrorBoundary label={vi.amenity.title}>
            <AmenityCard data={data?.amenities ?? null} isLoading={isFetching && !data?.amenities} onRetry={retry} />
          </CardErrorBoundary>
        )}
        {section === 'commute' && (
          <CardErrorBoundary label={vi.commute.title}>
            <CommuteCard
              data={data?.commute ?? null}
              isLoading={isFetching && destination !== null}
              onRetry={retry}
              onDestChange={onDestination}
              onModeChange={onMode}
              currentMode={mode}
              destination={destination}
              hasDest={destination !== null}
            />
          </CardErrorBoundary>
        )}
        {section === 'air' && (
          <CardErrorBoundary label={vi.airQuality.title}>
            <AirQualityCard data={data?.airQuality ?? null} isLoading={isFetching && !data?.airQuality} onRetry={retry}
              current={current ?? null} isCurrentLoading={currentQuery.isFetching && !current}
              onCurrentRetry={() => { void currentQuery.refetch() }}
              temperature={temperatureQuery.isError ? null : temperatureQuery.data ?? null}
              isTemperatureLoading={temperatureQuery.isFetching && !temperatureQuery.data}
              onTemperatureRetry={() => { void temperatureQuery.refetch() }} />
          </CardErrorBoundary>
        )}
      </div>

      <div className="panel-actions">
        {comparisonState === 'available' ? (
          <button type="button" onClick={onAddLocation} className="panel-action panel-action--primary">
            <span aria-hidden="true">⚖️</span>
            <span>{vi.compare.add}</span>
          </button>
        ) : savedCount > 0 && onOpenCompare ? (
          <button type="button" onClick={onOpenCompare} className="panel-action panel-action--primary">
            <span aria-hidden="true">⚖️</span>
            <span>{vi.compare.open(savedCount)}</span>
          </button>
        ) : (
          <button type="button" disabled className="panel-action panel-action--primary">
            {comparisonState === 'saved' ? vi.compare.added : vi.compare.full}
          </button>
        )}
        {isInsideHanoi(location) && (
          <button type="button" onClick={onShowIsochrone} className="panel-action">
            <span aria-hidden="true">🕒</span>
            <span>{vi.isochrone.show}</span>
          </button>
        )}
      </div>
    </section>
  )
}
