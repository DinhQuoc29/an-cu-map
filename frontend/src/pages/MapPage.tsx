import { lazy, Suspense, useState, useCallback, useMemo } from 'react'
import { skipToken, useQuery } from '@tanstack/react-query'
import CardErrorBoundary from '@/components/common/CardErrorBoundary'
import LoadingSpinner from '@/components/common/LoadingSpinner'
import ReportSheet from '@/components/report/ReportSheet'
import SearchBar from '@/components/common/SearchBar'
import CompareSheet, { type SavedLocation } from '@/components/report/CompareSheet'
import SavedHomesSheet from '@/components/report/SavedHomesSheet'
import IsochroneLegend from '@/components/map/IsochroneLegend'
import { fetchIsochrone } from '@/api/isochrone'
import type { CommuteDestination, TravelMode } from '@/api/types'
import { useAmenities } from '@/hooks/useAmenities'
import { useFloodAssessment } from '@/hooks/useFloodAssessment'
import { useCommunityFlood } from '@/hooks/useCommunityFlood'
import { toReportParams, useReport } from '@/hooks/useReport'
import { useSavedHomes, type SavedHome } from '@/hooks/useSavedHomes'
import type { LatLng } from '@/lib/geo'
import { decodeRouteShape } from '@/lib/routeShape'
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
  const [homesSheet, setHomesSheet] = useState<{ initialLocation: SavedLocation | null } | null>(null)
  const { homes, hasStorageError, update: updateHome } = useSavedHomes()
  const [showIsochrone, setShowIsochrone] = useState(false)
  const [destination, setDestination] = useState<CommuteDestination | null>(null)
  const [mode, setMode] = useState<TravelMode>('motor_scooter')
  const showRoute = destination !== null && !showIsochrone && !isCompareOpen && !homesSheet
  const report = useReport(selectedLocation && (isReportOpen || showRoute)
    ? toReportParams(selectedLocation, destination, mode) : null)
  const routeShape = showRoute ? report.data?.commute?.find(result => result.mode === mode)?.shape : null
  const mapRoute = useMemo(() => {
    const coordinates = routeShape ? decodeRouteShape(routeShape) : null
    return coordinates && destination ? { coordinates, destination } : undefined
  }, [routeShape, destination])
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
  const flood = useFloodAssessment(selectedLocation)

  const handleLocationSelect = useCallback((pos: LatLng, label: string | null = null) => {
    setSelectedLocation({ ...pos, id: locationId(pos), label })
    setShowIsochrone(false)
    setIsCompareOpen(false)
    setHomesSheet(null)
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
  const panelOpen = isReportOpen || isCompareOpen || !!homesSheet

  const openHomes = (initialLocation: SavedLocation | null) => {
    setIsReportOpen(false)
    setIsCompareOpen(false)
    setHomesSheet({ initialLocation })
  }

  const saveHome = (home: SavedHome) => {
    if (!updateHome(home.id, home)) return false
    setSavedLocations(locations => locations.map(location =>
      location.id === home.id ? { ...location, label: home.label } : location,
    ))
    return true
  }

  const toggleSavedHome = () => {
    if (!selectedLocation) return

    const existing = homes.find(home => home.id === selectedLocation.id)
    if (existing) {
      if (updateHome(existing.id)) {
        setSavedLocations(locations => locations.filter(location => location.id !== existing.id))
      }
      return
    }

    updateHome(selectedLocation.id, {
      ...selectedLocation,
      label: selectedLocation.label?.trim() || vi.report.coords(selectedLocation.lat, selectedLocation.lng),
      price: '',
      notes: '',
      status: 'considering',
    })
  }

  return (
    <div className={`map-page relative w-screen overflow-hidden ${panelOpen ? 'map-page--panel' : ''}`}>
      <main className="absolute inset-0">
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
            route={mapRoute}
            isochrone={origin ? isochrone.data : undefined}
            floodReports={floodReports.data}
            floodEvidence={flood.data?.evidence}
            panelOpen={panelOpen}
            amenityItems={selectedLocation ? amenitiesQuery.data?.items : undefined}
          />
        </Suspense>
      </CardErrorBoundary>

      {/* Thanh tìm kiếm nổi trên bản đồ */}
      <div className="map-search">
        <div className="w-full max-w-sm">
          <SearchBar onSelect={handleSearchSelect} />
        </div>
      </div>

      {/* Hint click khi chưa chọn vị trí */}
      {!selectedLocation && !panelOpen && (
        <div className="pointer-events-none absolute bottom-6 left-4 right-4 z-10 flex justify-center">
          <div className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white/95 px-4 py-3 shadow-lg backdrop-blur-sm">
            <span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-lg">
              🗺️
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-800">{vi.map.clickHint}</p>
              <p className="text-xs text-slate-500">{vi.map.clickSubHint}</p>
            </div>
          </div>
        </div>
      )}

      {!panelOpen && (origin || selectedLocation || savedLocations.length > 0 || homes.length > 0) && (
        <div className="map-dock">
          {origin && (
            <section className="pointer-events-auto max-w-full rounded-2xl border border-slate-200/80 bg-white/95 p-3 text-xs text-slate-700 shadow-lg backdrop-blur-sm" aria-label={vi.isochrone.title}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-semibold text-slate-900">{vi.isochrone.title}</h2>
                <button type="button" className="rounded-lg bg-slate-100 px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-200" onClick={() => {
                  setShowIsochrone(false)
                  setIsReportOpen(true)
                }}>
                  {vi.isochrone.hide}
                </button>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <select value={mode} onChange={event => setMode(event.target.value as TravelMode)} aria-label={vi.isochrone.mode}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-800">
                  {Object.entries(vi.commute.modes).map(([key, label]) => <option value={key} key={key}>{label}</option>)}
                </select>
              </div>
              {isochrone.isLoading && <p role="status" className="mt-2 text-primary-700">{vi.isochrone.loading}</p>}
              {isochrone.isError && <p role="alert" className="mt-2 text-red-700">{vi.isochrone.error}{' '}
                <button type="button" className="font-medium underline" onClick={() => { void isochrone.refetch() }}>{vi.compare.retry}</button>
              </p>}
              {isochrone.data && <IsochroneLegend />}
              <p className="mt-2 text-[11px] text-slate-400">Valhalla / OpenStreetMap · {vi.commute.disclaimer}</p>
            </section>
          )}
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => openHomes(null)}
              className="pointer-events-auto inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-primary-700 shadow-lg hover:bg-slate-50">
              {vi.homes.open(homes.length)}
            </button>
            {selectedLocation && !origin && <button type="button" onClick={() => { setIsCompareOpen(false); setIsReportOpen(true) }}
              className="pointer-events-auto inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-primary-700 shadow-lg hover:bg-slate-50">
              <img src="/petition.png" alt="" aria-hidden="true" className="h-5 w-5 object-contain" />{vi.report.open}
            </button>}
            {savedLocations.length > 0 && <button type="button" onClick={() => { setIsReportOpen(false); setIsCompareOpen(true) }}
              className="pointer-events-auto inline-flex items-center gap-1.5 rounded-xl bg-primary-600 px-3.5 py-2 text-sm font-semibold text-white shadow-lg hover:bg-primary-700">
              <span aria-hidden="true">⚖️</span>{vi.compare.open(savedLocations.length)}
            </button>}
          </div>
        </div>
      )}

      </main>

      {/* Bottom sheet báo cáo */}
      <ReportSheet
        key={selectedLocation?.id}
        location={selectedLocation}
        locationLabel={selectedLocation?.label}
        report={report}
        isOpen={isReportOpen}
        onClose={handleCloseSheet}
        destination={destination} mode={mode} onDestination={setDestination} onMode={setMode}
        comparisonState={comparisonState}
        savedCount={savedLocations.length}
        onOpenCompare={() => { setIsReportOpen(false); setIsCompareOpen(true) }}
        onAddLocation={() => {
          if (!selectedLocation || comparisonState !== 'available') return
          setSavedLocations(locations => [...locations, selectedLocation])
          setIsReportOpen(false)
          setIsCompareOpen(true)
        }}
        onShowIsochrone={() => { setIsReportOpen(false); setShowIsochrone(true) }}
        onSaveHome={toggleSavedHome}
        isHomeSaved={homes.some(home => home.id === selectedLocation?.id)}
      />
      {isCompareOpen && <CompareSheet locations={savedLocations} homes={homes} destination={destination} mode={mode}
        onDestination={setDestination} onMode={setMode}
        onRemove={id => setSavedLocations(locations => locations.filter(location => location.id !== id))}
        onClose={() => setIsCompareOpen(false)} />}
      {homesSheet && (
        <SavedHomesSheet homes={homes} initialLocation={homesSheet.initialLocation} comparison={savedLocations}
          hasStorageError={hasStorageError} onSave={saveHome}
          onDelete={id => {
            if (updateHome(id)) setSavedLocations(locations => locations.filter(location => location.id !== id))
          }}
          onView={home => handleSearchSelect(home, home.label)}
          onToggleCompare={home => setSavedLocations(locations => {
            if (locations.some(location => location.id === home.id)) {
              return locations.filter(location => location.id !== home.id)
            }
            if (locations.length >= 3) return locations
            const { id, lat, lng, label } = home
            return [...locations, { id, lat, lng, label }]
          })}
          onCompare={() => { setHomesSheet(null); setIsCompareOpen(true) }}
          onClose={() => setHomesSheet(null)}
        />
      )}
    </div>
  )
}
