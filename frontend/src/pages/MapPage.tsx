import { lazy, Suspense, useState, useCallback, useEffect, useMemo } from 'react'
import { skipToken, useQuery } from '@tanstack/react-query'
import CardErrorBoundary from '@/components/common/CardErrorBoundary'
import LoadingSpinner from '@/components/common/LoadingSpinner'
import ReportSheet from '@/components/report/ReportSheet'
import SearchBar from '@/components/common/SearchBar'
import HomeIcon from '@/components/report/HomeIcon'
import CompareSheet, { type SavedLocation } from '@/components/report/CompareSheet'
import SavedHomesSheet from '@/components/report/SavedHomesSheet'
import IsochroneLegend from '@/components/map/IsochroneLegend'
import { fetchIsochrone } from '@/api/isochrone'
import type { CommuteDestination, TravelMode } from '@/api/types'
import { useAmenities } from '@/hooks/useAmenities'
import { useFloodAssessment } from '@/hooks/useFloodAssessment'
import { toReportParams, useReport } from '@/hooks/useReport'
import { useSavedHomes, type SavedHome } from '@/hooks/useSavedHomes'
import type { LatLng } from '@/lib/geo'
import { decodeRouteShape } from '@/lib/routeShape'
import { vi } from '@/lib/i18n'
import { rentalLabels } from '@/lib/rentalLabels'
import { useRentalAssistant } from '@/hooks/useRentalAssistant'

const MapCanvas = lazy(() => import('@/components/map/MapCanvas'))
const RentalMap = lazy(() => import('@/components/rental/RentalMap'))

function locationId(position: LatLng) {
  return `${position.lat.toFixed(6)},${position.lng.toFixed(6)}`
}

/**
 * Trang chính — toàn màn hình bản đồ + thanh tìm kiếm + bottom sheet báo cáo.
 */
export default function MapPage() {
  const [rentals, setRentals] = useState(false)
  const assistant = useRentalAssistant()
  const [selectedLocation, setSelectedLocation] = useState<SavedLocation | null>(null)
  const [mapCenter, setMapCenter] = useState<LatLng | null>(null)
  const [isReportOpen, setIsReportOpen] = useState(false)
  const [selectedHomeIds, setSelectedHomeIds] = useState<string[]>([])
  const [isCompareOpen, setIsCompareOpen] = useState(false)
  const [isHomesOpen, setIsHomesOpen] = useState(false)
  const { homes, hasStorageError, update: updateHome } = useSavedHomes()
  const selectedHomes = useMemo(() => selectedHomeIds
    .map(id => homes.find(home => home.id === id))
    .filter((home): home is SavedHome => home !== undefined), [selectedHomeIds, homes])
  const [showIsochrone, setShowIsochrone] = useState(false)
  const [destination, setDestination] = useState<CommuteDestination | null>(null)
  const [mode, setMode] = useState<TravelMode>('motor_scooter')
  const showRoute = destination !== null && !showIsochrone && !isCompareOpen && !isHomesOpen && !rentals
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
  const flood = useFloodAssessment(selectedLocation)

  const handleLocationSelect = useCallback((pos: LatLng, label: string | null = null) => {
    setSelectedLocation({ ...pos, id: locationId(pos), label })
    setShowIsochrone(false)
    setIsCompareOpen(false)
    setIsHomesOpen(false)
    setIsReportOpen(true)
  }, [])

  const handleSearchSelect = useCallback((pos: LatLng, label: string) => {
    setMapCenter(pos)
    handleLocationSelect(pos, label)
  }, [handleLocationSelect])

  const handleCloseSheet = useCallback(() => {
    setIsReportOpen(false)
  }, [])

  const panelOpen = isReportOpen || isCompareOpen || isHomesOpen

  useEffect(() => {
    const savedIds = new Set(homes.map(home => home.id))
    setSelectedHomeIds(ids => ids.every(id => savedIds.has(id)) ? ids : ids.filter(id => savedIds.has(id)))
  }, [homes])

  useEffect(() => {
    if (isCompareOpen && selectedHomes.length < 2) {
      setIsCompareOpen(false)
      setIsHomesOpen(true)
    }
  }, [isCompareOpen, selectedHomes.length])

  const openHomes = () => {
    setIsReportOpen(false)
    setIsCompareOpen(false)
    setIsHomesOpen(true)
  }

  const saveHome = (home: SavedHome) => {
    return updateHome(home.id, home)
  }

  const toggleSavedHome = () => {
    if (!selectedLocation) return

    const existing = homes.find(home => home.id === selectedLocation.id)
    if (existing) {
      if (updateHome(existing.id)) {
        setSelectedHomeIds(ids => ids.filter(id => id !== existing.id))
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

  if (rentals) return (
    <Suspense fallback={<LoadingSpinner />}>
      <RentalMap initial={selectedLocation} assistant={assistant} onClose={() => setRentals(false)}
        onReport={item => {
          setRentals(false)
          handleSearchSelect({ lat: item.lat, lng: item.lng }, item.title)
        }}
        isSaved={item => homes.some(home => home.id === locationId(item))}
        onSave={item => {
          const id = locationId(item)
          return updateHome(id, {
            id, lat: item.lat, lng: item.lng, label: item.title, status: 'considering',
            price: `${item.rent / 1e6} triệu/tháng`, notes: item.address,
          })
        }} />
    </Suspense>
  )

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
            floodEvidence={flood.data?.evidence}
            panelOpen={panelOpen}
            compareOpen={isCompareOpen}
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
        <div className="pointer-events-none absolute bottom-36 left-4 right-4 z-10 flex justify-center sm:bottom-24">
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

      {!panelOpen && (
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
            {!origin && <button type="button" onClick={() => setRentals(true)}
              className="panel-action panel-action--primary pointer-events-auto text-sm shadow-md">
              <HomeIcon name="house" className="size-5" />{rentalLabels.browse}
            </button>}
            <button type="button" onClick={openHomes}
              className="pointer-events-auto inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-primary-700 shadow-lg hover:bg-slate-50">
              {vi.homes.open(homes.length)}
            </button>
            {selectedLocation && !origin && <button type="button" onClick={() => { setIsCompareOpen(false); setIsReportOpen(true) }}
              className="pointer-events-auto inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-primary-700 shadow-lg hover:bg-slate-50">
              <img src="/petition.png" alt="" aria-hidden="true" className="h-5 w-5 object-contain" />{vi.report.open}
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
        onShowIsochrone={() => { setIsReportOpen(false); setShowIsochrone(true) }}
        onSaveHome={toggleSavedHome}
        isHomeSaved={homes.some(home => home.id === selectedLocation?.id)}
      />
      {isCompareOpen && <CompareSheet locations={selectedHomes} homes={homes} destination={destination} mode={mode}
        onDestination={setDestination} onMode={setMode}
        onRemove={id => setSelectedHomeIds(ids => ids.filter(selectedId => selectedId !== id))}
        onAddHome={openHomes}
        onClose={() => setIsCompareOpen(false)} />}
      {isHomesOpen && (
        <SavedHomesSheet homes={homes} comparison={selectedHomes}
          onClearComparison={() => setSelectedHomeIds([])}
          hasStorageError={hasStorageError} onSave={saveHome}
          onDelete={id => {
            if (updateHome(id)) setSelectedHomeIds(ids => ids.filter(selectedId => selectedId !== id))
          }}
          onView={home => handleSearchSelect(home, home.label)}
          onToggleCompare={home => setSelectedHomeIds(ids => {
            if (ids.includes(home.id)) {
              return ids.filter(id => id !== home.id)
            }
            if (ids.length >= 3 || !homes.some(saved => saved.id === home.id)) return ids
            return [...ids, home.id]
          })}
          onCompare={() => {
            if (selectedHomes.length < 2) return
            setIsHomesOpen(false)
            setIsCompareOpen(true)
          }}
          onClose={() => setIsHomesOpen(false)}
        />
      )}
    </div>
  )
}
