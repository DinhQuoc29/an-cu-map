import { useState, useRef, useEffect, type KeyboardEvent } from 'react'
import { useGeocode } from '@/hooks/useGeocode'
import type { GeocodeResult } from '@/api/types'
import type { LatLng } from '@/lib/geo'
import { vi } from '@/lib/i18n'

interface SearchBarProps {
  onSelect: (pos: LatLng, label: string) => void
}

/**
 * Thanh tìm kiếm địa điểm và địa chỉ.
 * Debounce: chỉ fetch khi query >= 3 ký tự (xử lý trong useGeocode).
 */
export default function SearchBar({ onSelect }: SearchBarProps) {
  const [query, setQuery] = useState('')
  const [isOpen, setIsOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLUListElement>(null)

  const { data: results, isLoading, isError, isDebouncing, refetch } = useGeocode(query)

  // Reset vị trí bàn phím khi nội dung tìm kiếm đổi.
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
    setQuery(result.displayName)
    setIsOpen(false)
    onSelect({ lat: result.lat, lng: result.lng }, result.displayName)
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
      if (isDebouncing || isLoading || isError) return
      if (activeIndex >= 0) {
        const result = results[activeIndex]
        if (result) handleSelect(result)
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false)
    }
  }

  return (
    <div
      className="relative w-full max-w-sm"
      role="search"
      onBlur={event => {
        const nextFocus = event.relatedTarget
        if (!(nextFocus instanceof Node) || !event.currentTarget.contains(nextFocus)) setIsOpen(false)
      }}
    >
      <div className="flex items-center gap-2 rounded-2xl border border-slate-200/90 bg-white/95 px-3.5 py-2.5 shadow-lg backdrop-blur-sm transition-shadow focus-within:border-primary-400 focus-within:ring-2 focus-within:ring-primary-500/20">
        {/* Icon tìm kiếm */}
        <svg className="h-4 w-4 text-primary-600 flex-shrink-0" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35M17 11A6 6 0 105 11a6 6 0 0012 0z" />
        </svg>

        <input
          ref={inputRef}
          role="combobox"
          type="search"
          value={query}
          onChange={(e) => {
            const value = e.target.value
            setQuery(value)
            setIsOpen(value.trim().length >= 3)
          }}
          onKeyDown={handleKeyDown}
          onFocus={() => query.trim().length >= 3 && setIsOpen(true)}
          placeholder={vi.map.searchPlaceholder}
          className="min-w-0 flex-1 text-sm outline-none bg-transparent placeholder-gray-400"
          aria-label={vi.map.searchPlaceholder}
          aria-autocomplete="list"
          aria-haspopup="listbox"
          aria-controls={isOpen ? 'search-results' : undefined}
          aria-activedescendant={isOpen && !isDebouncing && !isLoading && !isError && activeIndex >= 0 && results[activeIndex] ? `search-option-${activeIndex}` : undefined}
          aria-expanded={isOpen}
          aria-busy={isOpen && (isDebouncing || isLoading)}
        />

        {/* Loading indicator */}
        {isLoading && (
          <svg aria-hidden="true" className="h-4 w-4 animate-spin text-primary-500 flex-shrink-0" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
        )}

        {/* Clear button */}
        {query && (
          <button
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => { setQuery(''); setIsOpen(false) }}
            className="rounded-lg p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
            aria-label={vi.map.clearSearch}
          >
            <svg className="h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>

      {/* Dropdown kết quả */}
      {isOpen && (
        <div
          id="search-results"
          className="absolute top-full mt-1 w-full overflow-hidden rounded-xl border border-gray-100 bg-white shadow-lg z-50"
        >
          {isError ? (
            <div role="alert" className="flex items-center justify-between gap-3 px-4 py-3 text-sm text-red-700">
              <span>{vi.map.errorSearch}</span>
              <button
                type="button"
                onMouseDown={event => event.preventDefault()}
                onClick={() => { void refetch() }}
                className="shrink-0 font-medium underline"
              >
                {vi.map.retrySearch}
              </button>
            </div>
          ) : (
            <ul
              ref={listRef}
              role="listbox"
              aria-label={vi.map.searchResults}
              className="max-h-64 overflow-y-auto"
            >
              {isDebouncing || isLoading ? (
                <li role="presentation" className="px-4 py-3 text-sm text-gray-500">
                  <span role="status" aria-live="polite">{vi.map.searching}</span>
                </li>
              ) : results.length === 0 ? (
                <li role="presentation" className="px-4 py-3 text-sm text-gray-500">
                  <span role="status">{vi.map.noResults}</span>
                </li>
              ) : (
                results.map((result, i) => (
                  <li
                    key={result.placeId}
                    id={`search-option-${i}`}
                    data-result-index={i}
                    role="option"
                    aria-selected={i === activeIndex}
                    onMouseEnter={() => setActiveIndex(i)}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => handleSelect(result)}
                    className={`flex items-start gap-2.5 border-b border-slate-50 px-3.5 py-2.5 text-sm cursor-pointer transition-colors last:border-b-0 ${
                      i === activeIndex ? 'bg-primary-50 text-primary-700' : 'hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <span aria-hidden="true" className="mt-0.5 text-xs text-slate-400">📍</span>
                    <span className="line-clamp-2">{result.displayName}</span>
                  </li>
                ))
              )}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}

