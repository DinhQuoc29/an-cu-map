import { lazy, Suspense, useState, useCallback, useLayoutEffect, useRef } from 'react'
import { skipToken, useQuery } from '@tanstack/react-query'
import CardErrorBoundary from '@/components/common/CardErrorBoundary'
import LoadingSpinner from '@/components/common/LoadingSpinner'
import ReportSheet from '@/components/report/ReportSheet'
import SearchBar from '@/components/common/SearchBar'
import CompareSheet, { type SavedLocation } from '@/components/report/CompareSheet'
import IsochroneLegend from '@/components/map/IsochroneLegend'
import { fetchIsochrone } from '@/api/isochrone'
import type { CommuteDestination, TravelMode } from '@/api/types'
import { useAmenities } from '@/hooks/useAmenities'
import { useCommunityFlood } from '@/hooks/useCommunityFlood'
import type { LatLng } from '@/lib/geo'
import { vi } from '@/lib/i18n'

const MapCanvas = lazy(() => import('@/components/map/MapCanvas'))

function locationId(position: LatLng) {
  return `${position.lat.toFixed(6)},${position.lng.toFixed(6)}`
}

/**
 * Trang chính — toàn màn hình bản đồ + thanh tìm kiếm + bottom sheet báo cáo.
 */
export default function MapPage() {
  const [selectedLocation, setSelectedLocation] = useState<SavedLocation | null>(null)
  const [mapCenter, setMapCenter] = useState<LatLng | null>(null)
  const [isReportOpen, setIsReportOpen] = useState(false)
  const [savedLocations, setSavedLocations] = useState<SavedLocation[]>([])
  const [isCompareOpen, setIsCompareOpen] = useState(false)
  const [showIsochrone, setShowIsochrone] = useState(false)
  const [destination, setDestination] = useState<CommuteDestination | null>(null)
  const [mode, setMode] = useState<TravelMode>('motor_scooter')
  const backgroundRef = useRef<HTMLElement | null>(null)
  const modalOpen = isReportOpen || isCompareOpen

  useLayoutEffect(() => {
    const background = backgroundRef.current
    if (!background) return
    background.inert = modalOpen
    return () => { background.inert = false }
  }, [modalOpen])

  const origin = showIsochrone ? selectedLocation : null
  const isochrone = useQuery({
    queryKey: ['isochrone', origin?.id, mode],
    queryFn: origin ? ({ signal }) => fetchIsochrone(origin, mode, signal) : skipToken,
    staleTime: 5 * 60_000, retry: false,
  })

  // Tiện ích gần nhất vị trí đã chọn (bản đồ + report cùng dùng nguồn này)
  const amenitiesQuery = useAmenities(
    selectedLocation?.lat ?? null,
    selectedLocation?.lng ?? null,
  )
  const floodReports = useCommunityFlood(selectedLocation)

  const handleLocationSelect = useCallback((pos: LatLng, label: string | null = null) => {
    setSelectedLocation({ ...pos, id: locationId(pos), label })
    setShowIsochrone(false)
    setIsCompareOpen(false)
    setIsReportOpen(true)
  }, [])

  const handleSearchSelect = useCallback((pos: LatLng, label: string) => {
    setMapCenter(pos)
    handleLocationSelect(pos, label)
  }, [handleLocationSelect])

  const handleCloseSheet = useCallback(() => {
    setIsReportOpen(false)
  }, [])

  const comparisonState = savedLocations.some(location => location.id === selectedLocation?.id)
    ? 'saved' : savedLocations.length >= 3 ? 'full' : 'available'

  return (
    <div className="map-page relative w-screen overflow-hidden">
      <main ref={backgroundRef} className="absolute inset-0" aria-hidden={modalOpen || undefined}>
      {/* Bản đồ toàn màn hình */}
      <CardErrorBoundary fallback={(
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-slate-100 p-6 text-center" role="alert">
          <p className="text-sm text-gray-700">{vi.map.loadError}</p>
          <button type="button" className="rounded-lg bg-white px-3 py-2 text-sm font-medium text-primary-700 shadow" onClick={() => window.location.reload()}>
            {vi.map.reload}
          </button>
        </div>
      )}>
        <Suspense fallback={(
          <div className="absolute inset-0 flex items-center justify-center bg-slate-100" aria-busy="true">
            <LoadingSpinner size="lg" label={vi.map.loading} />
          </div>
        )}>
          <MapCanvas
            onLocationSelect={handleLocationSelect}
            selectedLocation={selectedLocation}
            center={mapCenter}
            isochrone={origin ? isochrone.data : undefined}
            floodReports={floodReports.data}
            amenityItems={selectedLocation ? amenitiesQuery.data?.items : undefined}
          />
        </Suspense>
      </CardErrorBoundary>

      {/* Thanh tìm kiếm nổi trên bản đồ */}
      <div className="absolute top-4 left-4 right-4 z-10 flex justify-center">
        <div className="w-full max-w-sm">
          <SearchBar onSelect={handleSearchSelect} />
        </div>
      </div>

      {/* Hint click khi chưa chọn vị trí */}
      {!selectedLocation && (
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-10 pointer-events-none">
          <div className="bg-white/90 backdrop-blur-sm rounded-full px-4 py-2 shadow-md">
            <p className="text-sm text-gray-600">{vi.map.clickHint}</p>
          </div>
        </div>
      )}

      {!isReportOpen && !isCompareOpen && (origin || selectedLocation || savedLocations.length > 0) && (
        <div className="pointer-events-none absolute bottom-9 left-3 right-14 z-20 flex flex-col items-start gap-2">
          {origin && (
            <section className="pointer-events-auto max-w-full rounded-lg bg-white p-2.5 text-xs text-gray-700 shadow-md" aria-label={vi.isochrone.title}>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-semibold">{vi.isochrone.title}</h2>
                <select value={mode} onChange={event => setMode(event.target.value as TravelMode)} aria-label={vi.isochrone.mode}
                  className="rounded border border-gray-300 px-1.5 py-1">
                  {Object.entries(vi.commute.modes).map(([key, label]) => <option value={key} key={key}>{label}</option>)}
                </select>
                <button type="button" className="rounded px-1.5 py-1 font-medium text-primary-700" onClick={() => setShowIsochrone(false)}>{vi.isochrone.hide}</button>
              </div>
              {isochrone.isLoading && <p role="status" className="mt-1">{vi.isochrone.loading}</p>}
              {isochrone.isError && <p role="alert" className="mt-1 text-red-700">{vi.isochrone.error}{' '}
                <button type="button" className="underline" onClick={() => { void isochrone.refetch() }}>{vi.compare.retry}</button>
              </p>}
              {isochrone.data && <IsochroneLegend />}
              <p className="mt-1 text-gray-500">Valhalla / OpenStreetMap · {vi.commute.disclaimer}</p>
            </section>
          )}
          <div className="flex flex-wrap gap-2">
            {selectedLocation && <button type="button" onClick={() => { setIsCompareOpen(false); setIsReportOpen(true) }}
              className="pointer-events-auto rounded-lg bg-white px-3 py-2 text-sm font-medium text-primary-700 shadow-md">{vi.report.open}</button>}
            {savedLocations.length > 0 && <button type="button" onClick={() => { setIsReportOpen(false); setIsCompareOpen(true) }}
              className="pointer-events-auto rounded-lg bg-primary-600 px-3 py-2 text-sm font-medium text-white shadow-md">{vi.compare.open(savedLocations.length)}</button>}
          </div>
        </div>
      )}

      </main>

      {modalOpen && <div className="fixed inset-0 z-40 bg-black/20" aria-hidden="true"
        onClick={() => { setIsReportOpen(false); setIsCompareOpen(false) }} />}

      {/* Bottom sheet báo cáo */}
      <ReportSheet
        location={selectedLocation}
        isOpen={isReportOpen}
        onClose={handleCloseSheet}
        destination={destination} mode={mode} onDestination={setDestination} onMode={setMode}
        comparisonState={comparisonState}
        onAddLocation={() => {
          if (!selectedLocation || comparisonState !== 'available') return
          setSavedLocations(locations => [...locations, selectedLocation])
          setIsReportOpen(false)
          setIsCompareOpen(true)
        }}
        onShowIsochrone={() => { setIsReportOpen(false); setShowIsochrone(true) }}
      />
      {isCompareOpen && <CompareSheet locations={savedLocations} destination={destination} mode={mode}
        onDestination={setDestination} onMode={setMode}
        onRemove={id => setSavedLocations(locations => locations.filter(location => location.id !== id))}
        onClose={() => setIsCompareOpen(false)} />}
    </div>
  )
}
