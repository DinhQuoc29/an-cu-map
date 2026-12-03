import { useState } from 'react'
import { isInsideHanoi, type LatLng } from '@/lib/geo'
import type { CommuteDestination, TravelMode } from '@/api/types'
import { vi } from '@/lib/i18n'
import useSheetFocus from '@/hooks/useSheetFocus'
import SheetHandle from '@/components/common/SheetHandle'
import { toReportParams, useReport } from '@/hooks/useReport'
import { useFloodAssessment } from '@/hooks/useFloodAssessment'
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
  comparisonState: 'available' | 'saved' | 'full'
}

export default function ReportSheet({ location, locationLabel, isOpen, onClose, destination, mode, onDestination, onMode,
  onAddLocation, onShowIsochrone, comparisonState }: Props) {
  const { data, isError, isFetching, refetch } = useReport(isOpen && location ? toReportParams(location, destination, mode) : null)
  const flood = useFloodAssessment(isOpen ? location : null)
  const { dialogRef, focusTargetRef } = useSheetFocus<HTMLButtonElement>(isOpen && !!location, false)
  const [expanded, setExpanded] = useState(false)
  const [section, setSection] = useState('flood')
  if (!isOpen || !location) return null
  const floodData = flood.data ?? data?.floodRisk ?? null
  const retry = () => { void refetch() }
  const tabs = [
    ['flood', vi.report.sections.flood], ['amenities', vi.report.sections.amenities],
    ['commute', vi.report.sections.commute], ['air', vi.report.sections.air],
  ]

  return (
    <section ref={dialogRef} id="report-sheet" className={`bottom-sheet ${expanded ? 'bottom-sheet--expanded' : 'bottom-sheet--collapsed'}`}
      role="dialog" aria-labelledby="report-sheet-title" tabIndex={-1}
      onKeyDown={event => { if (event.key === 'Escape') { event.stopPropagation(); onClose() } }}>
      <div className="panel-heading">
        <SheetHandle expanded={expanded} onExpandedChange={setExpanded} controlsId="report-sheet-content" />
        <div className="flex items-start justify-between gap-3 px-4 pb-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary-600">{vi.app.name}</p>
            <h2 id="report-sheet-title" className="text-lg font-bold text-slate-900">{vi.report.title}</h2>
            {locationLabel && <p className="mt-1 line-clamp-2 text-sm text-slate-600" title={locationLabel}>{locationLabel}</p>}
            <p className="mt-1 font-mono text-xs text-slate-400">{vi.report.coords(location.lat, location.lng)}</p>
          </div>
          <button ref={focusTargetRef} type="button" onClick={onClose} className="panel-close" aria-label={vi.report.close}>
            <span aria-hidden="true">×</span><span className="text-xs">{vi.report.close}</span>
          </button>
        </div>
        <nav className="report-tabs" aria-label={vi.report.sectionsLabel}>
          {tabs.map(([key, label]) => <button type="button" key={key} aria-pressed={section === key}
            onClick={() => setSection(key ?? 'flood')} className={section === key ? 'report-tab report-tab--active' : 'report-tab'}>{label}</button>)}
        </nav>
      </div>
      <div id="report-sheet-content" className="panel-body" key={section}>
        {section === 'flood' && <>
          <CardErrorBoundary label={vi.flood.title}>
            <FloodCard data={floodData} isLoading={!floodData && (isFetching || flood.isFetching)}
              isError={!floodData && (flood.isError || (isError && !data))}
              onRetry={() => { void flood.refetch(); retry() }} />
          </CardErrorBoundary>
          <CardErrorBoundary label={vi.communityFlood.title}><CommunityFloodCard key={`${location.lat},${location.lng}`} location={location} /></CardErrorBoundary>
        </>}
        {section === 'amenities' && <CardErrorBoundary label={vi.amenity.title}>
          <AmenityCard data={data?.amenities ?? null} isLoading={isFetching && !data?.amenities} onRetry={retry} />
        </CardErrorBoundary>}
        {section === 'commute' && <CardErrorBoundary label={vi.commute.title}>
          <CommuteCard data={data?.commute ?? null} isLoading={isFetching && destination !== null} onRetry={retry}
            onDestChange={onDestination} onModeChange={onMode} currentMode={mode} destination={destination} hasDest={destination !== null} />
        </CardErrorBoundary>}
        {section === 'air' && <CardErrorBoundary label={vi.airQuality.title}>
          <AirQualityCard data={data?.airQuality ?? null} isLoading={isFetching && !data?.airQuality} onRetry={retry} />
        </CardErrorBoundary>}
      </div>
      <div className="panel-actions">
        <button type="button" onClick={onAddLocation} disabled={comparisonState !== 'available'} className="panel-action panel-action--primary">
          {comparisonState === 'saved' ? vi.compare.added : comparisonState === 'full' ? vi.compare.full : vi.compare.add}
        </button>
        {isInsideHanoi(location) && <button type="button" onClick={onShowIsochrone} className="panel-action">{vi.isochrone.show}</button>}
      </div>
    </section>
  )
}
