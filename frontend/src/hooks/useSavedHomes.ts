import { useEffect, useState } from 'react'
import type { SavedLocation } from '@/components/report/CompareSheet'
import { isInsideHanoi } from '@/lib/geo'
import { vi } from '@/lib/i18n'

export type HomeStatus = keyof typeof vi.homes.statuses
export type SavedHome = SavedLocation & {
  label: string
  price: string
  notes: string
  status: HomeStatus
}

const storageKey = 'an-cu-map.saved-homes.v1'

function isSavedHome(value: unknown): value is SavedHome {
  if (typeof value !== 'object' || value === null) return false
  const home = value as Partial<SavedHome>
  return typeof home.id === 'string' && typeof home.label === 'string' &&
    typeof home.price === 'string' && typeof home.notes === 'string' &&
    (home.status === 'considering' || home.status === 'visited' || home.status === 'excluded') &&
    typeof home.lat === 'number' && typeof home.lng === 'number' &&
    isInsideHanoi({ lat: home.lat, lng: home.lng })
}

function readHomes(): SavedHome[] {
  const raw = window.localStorage.getItem(storageKey)
  if (raw === null) return []
  const entries: unknown = JSON.parse(raw)
  if (!Array.isArray(entries) || !entries.every(isSavedHome)) throw new Error('Invalid saved homes')
  return entries.map(home => ({
    ...home,
    label: home.label.replace(/^\[(Tin mẫu|Mô phỏng|Chưa xác minh|Demo)\]\s*/, ''),
  }))
}

function loadHomes() {
  try {
    return { homes: readHomes(), hasStorageError: false }
  } catch {
    return { homes: [], hasStorageError: true }
  }
}

export function useSavedHomes() {
  const [state, setState] = useState(loadHomes)

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.storageArea === window.localStorage && (event.key === storageKey || event.key === null)) {
        setState(loadHomes())
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const update = (id: string, home?: SavedHome) => {
    try {
      const homes = readHomes()
      const existing = homes.some(item => item.id === id)
      const next = home && !existing ? [...homes, home] : homes.flatMap(item =>
        item.id === id ? (home ? [home] : []) : [item],
      )
      window.localStorage.setItem(storageKey, JSON.stringify(next))
      setState({ homes: next, hasStorageError: false })
      return true
    } catch {
      setState(previous => ({ ...previous, hasStorageError: true }))
      return false
    }
  }

  return { ...state, update }
}
