import { useState, useRef, useEffect, type KeyboardEvent } from 'react'
import { skipToken, useQuery } from '@tanstack/react-query'
import { reverseGeocode } from '@/api/geocode'
import { useGeocode } from '@/hooks/useGeocode'
import type { CommuteDestination, GeocodeResult, TravelMode } from '@/api/types'
import { vi } from '@/lib/i18n'
import { TRAVEL_MODES } from '@/lib/commute'
import type { LatLng } from '@/lib/geo'
import TravelModeIcon from '@/components/common/TravelModeIcon'

export type CommuteOrigin = LatLng & { label?: string | null }

interface CommuteInputProps {
  onDestChange: (dest: CommuteDestination | null) => void
  origin?: CommuteOrigin
  destination?: CommuteDestination | null
  onModeChange: (mode: TravelMode) => void
  currentMode: TravelMode
}

function CommuteOriginField({ origin }: { origin: CommuteOrigin }) {
  const { lat, lng, label } = origin
  const address = useQuery({
    queryKey: ['reverse-geocode', lat, lng],
    queryFn: label ? skipToken : ({ signal }) => reverseGeocode({ lat, lng }, signal),
    staleTime: 5 * 60_000,
    retry: false,
  })
  const displayName = label || address.data
  const status = address.isPending ? vi.commute.lookingUpAddress
    : address.isError ? vi.commute.addressUnavailable : vi.commute.addressNotFound

  return (
    <div className="flex min-h-12 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
      <span aria-hidden="true" className="grid h-4 w-4 shrink-0 place-items-center">
        <img src="/gps.png" alt="" className="h-4 w-4 object-contain" />
      </span>
      <div className="min-w-0">
        <p className="text-xs font-medium text-slate-500">{vi.commute.origin}</p>
        <div aria-live="polite">
          <p className="break-words text-sm text-slate-800">{displayName || vi.report.coords(lat, lng)}</p>
          {!displayName && <p className="text-xs text-slate-500">{status}</p>}
        </div>
      </div>
    </div>
  )
}

/**
 * Thanh nhập điểm đến + chọn phương tiện cho CommuteCard.
 * Dùng lại cùng logic tìm kiếm với SearchBar (useGeocode).
 */
export default function CommuteInput({ onDestChange, onModeChange, currentMode, origin, destination }: CommuteInputProps) {
  const [draft, setDraft] = useState('')
  const query = destination?.label ?? draft
  const [isOpen, setIsOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLUListElement>(null)

  const { data: results, isLoading, isError, isDebouncing, refetch } = useGeocode(isOpen ? query : '')

  useEffect(() => {
    setActiveIndex(-1)
  }, [query])

  useEffect(() => {
    if (activeIndex < 0) return
    listRef.current
      ?.querySelector<HTMLElement>(`[data-result-index="${activeIndex}"]`)
      ?.scrollIntoView({ block: 'nearest' })
  }, [activeIndex])

  function handleSelect(result: GeocodeResult) {
    setDraft(destination === undefined ? result.displayName : '')
    setIsOpen(false)
    onDestChange({ lat: result.lat, lng: result.lng, label: result.displayName })
    inputRef.current?.blur()
  }

  function handleClear() {
    setDraft('')
    setIsOpen(false)
    onDestChange(null)
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (!isOpen) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      if (isDebouncing || isLoading || isError || results.length === 0) return
      setActiveIndex((i) => Math.min(i + 1, results.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      if (isDebouncing || isLoading || isError || results.length === 0) return
      setActiveIndex((i) => Math.max(i - 1, 0))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (isDebouncing || isLoading || isError || activeIndex < 0) return
      const result = results[activeIndex]
      if (result) handleSelect(result)
    } else if (e.key === 'Escape') {
      e.preventDefault()
      e.stopPropagation()
      setIsOpen(false)
    }
  }

  const modePicker = (
    <div className="grid grid-cols-4 gap-1.5">
      {TRAVEL_MODES.map(({ key }) => {
        const active = currentMode === key
        return (
          <button
            key={key}
            type="button"
            onClick={() => onModeChange(key)}
            title={vi.commute.modes[key]}
            aria-label={vi.commute.modes[key]}
            aria-pressed={active}
            className={`flex flex-col items-center justify-center gap-1 rounded-xl border px-1.5 py-2 text-xs transition-all ${
              active
                ? 'border-primary-600 bg-primary-600 font-semibold text-white shadow-sm'
                : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
            }`}
          >
            <TravelModeIcon mode={key} size="md" inverted={active} />
            <span className="text-[11px] leading-tight">{vi.commute.modes[key]}</span>
          </button>
        )
      })}
    </div>
  )

  return (
    <div className="space-y-2.5">
      {origin && modePicker}
      {origin && <CommuteOriginField origin={origin} />}
      <div className="relative">
        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 transition-colors focus-within:border-primary-400 focus-within:bg-white focus-within:ring-2 focus-within:ring-primary-500/20">
          <span aria-hidden="true" className="grid h-4 w-4 shrink-0 place-items-center">
            <img src="/gps-red.png" alt="" className="h-4 w-4 object-contain" />
          </span>
          <div className="flex min-w-0 flex-1 flex-col">
            {origin && <span aria-hidden="true" className="text-xs font-medium text-slate-500">{vi.commute.destination}</span>}
            <input
              ref={inputRef}
              role="combobox"
              type="search"
              value={query}
              onChange={(e) => {
                const value = e.target.value
                setDraft(value)
                setIsOpen(value.trim().length >= 3)
                onDestChange(null)
              }}
              onKeyDown={handleKeyDown}
              onFocus={() => !destination && query.trim().length >= 3 && setIsOpen(true)}
              onBlur={() => setIsOpen(false)}
              placeholder={vi.commute.destinationPlaceholder}
              className="w-full min-w-0 bg-transparent text-sm text-slate-800 outline-none placeholder-slate-400"
              aria-label={vi.commute.destination}
              aria-autocomplete="list"
              aria-haspopup="listbox"
              aria-controls={isOpen ? 'commute-search-results' : undefined}
              aria-activedescendant={isOpen && !isDebouncing && !isLoading && !isError && activeIndex >= 0 && results[activeIndex] ? `commute-search-option-${activeIndex}` : undefined}
              aria-expanded={isOpen && query.trim().length >= 3}
              aria-busy={isOpen && (isDebouncing || isLoading)}
            />
          </div>
          {isLoading && (
            <svg className="h-3.5 w-3.5 animate-spin text-primary-500" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
          )}
          {query && (
            <button type="button" onClick={handleClear} className="rounded p-0.5 text-slate-400 hover:bg-slate-200/60 hover:text-slate-600" aria-label={vi.commute.clearDestination}>
              <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>

        {/* Dropdown kết quả */}
        {isOpen && query.trim().length >= 3 && (
          isError ? (
            <div id="commute-search-results" role="alert" className="absolute top-full mt-1 flex w-full items-center justify-between gap-3 rounded-xl border border-slate-100 bg-white px-3 py-2 text-xs text-red-700 shadow-lg z-50">
              <span>{vi.map.errorSearch}</span>
              <button type="button" onMouseDown={event => event.preventDefault()}
                onClick={() => { void refetch() }} className="shrink-0 font-medium underline">
                {vi.map.retrySearch}
              </button>
            </div>
          ) : (
            <ul
              ref={listRef}
              id="commute-search-results"
              role="listbox"
              aria-label={vi.map.searchResults}
              className="absolute top-full mt-1 w-full bg-white rounded-xl shadow-lg border border-slate-100 z-50 max-h-48 overflow-y-auto"
            >
              {isDebouncing || isLoading ? (
                <li role="presentation" className="px-3 py-2 text-xs text-slate-500">
                  <span role="status" aria-live="polite">{vi.map.searching}</span>
                </li>
              ) : results.length === 0 ? (
                <li role="presentation" className="px-3 py-2 text-xs text-slate-500">
                  <span role="status">{vi.map.noResults}</span>
                </li>
              ) : results.map((result, i) => (
                <li
                  key={result.placeId}
                  id={`commute-search-option-${i}`}
                  data-result-index={i}
                  role="option"
                  aria-selected={i === activeIndex}
                  onMouseEnter={() => setActiveIndex(i)}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => handleSelect(result)}
                  className={`flex items-start gap-2 border-b border-slate-50 px-3 py-2 text-xs cursor-pointer transition-colors last:border-b-0 ${
                    i === activeIndex ? 'bg-primary-50 text-primary-700' : 'hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <span aria-hidden="true" className="mt-0.5 text-[11px] text-slate-400">📍</span>
                  <span className="line-clamp-2">{result.displayName}</span>
                </li>
              ))}
            </ul>
          )
        )}
      </div>

      {!origin && modePicker}
    </div>
  )
}
