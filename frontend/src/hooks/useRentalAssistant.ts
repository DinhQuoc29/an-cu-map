import { useRef, useState } from 'react'
import { message, rentalApi, type Rental } from '@/api/rentals'
import type { AmenityCategory, FloodAlert, GeocodeResult, TravelMode } from '@/api/types'

export interface Criteria {
  kind: Rental['kind'] | null
  district: string | null
  minRent: number | null
  maxRent: number | null
  below: boolean
  minArea: number | null
  maxArea: number | null
  above: boolean
  destination: string | null
  mode: TravelMode | null
  minutes: number | null
  under: boolean
  radiusM: number | null
  amenities: AmenityCategory[]
  amenityRadiusM: number | null
  required: string[]
  preferred: string[]
  priorities: string[]
  flood: boolean
}

export interface Match {
  listing: Rental
  rank: number
  score: number
  reasons: string[]
  limitations: string[]
  floodCount: number | null
  alerts: FloodAlert[]
}

interface Target {
  lat: number
  lon: number
}
interface Result {
  criteria: Criteria
  target: Target | null
  choices: GeocodeResult[]
  answer: string
  total: number
  matches: Match[]
  basic: boolean
  partial: boolean
}

type Action =
  | { message: string }
  | { criteria: Criteria; target: Target | null; offset: number; label?: string }

export function useRentalAssistant() {
  const [active, setActive] = useState(false)
  const [draft, setDraft] = useState('')
  const [focused, setFocused] = useState<number>()
  const [history, setHistory] = useState<{ user: string; answer: string }[]>([])
  const [result, setResult] = useState<Result>()
  const [pending, setPending] = useState<Action>()
  const [failure, setFailure] = useState<{ action: Action; error: string }>()
  const sequence = useRef(0)

  async function run(action: Action) {
    if (pending) return
    const id = ++sequence.current
    setPending(action)
    setFailure(undefined)
    const chat = 'message' in action
    try {
      const data = await rentalApi<Result>(
        chat ? '/assistant/chat' : '/assistant/search',
        'POST',
        chat
          ? { message: action.message, previous: result?.criteria, target: result?.target }
          : action,
      )
      if (id !== sequence.current) return
      if (!chat && action.offset > 0 && result) {
        const merged = [...result.matches, ...data.matches]
        const unique = [...new Map(merged.map((m) => [m.listing.id, m])).values()]
        setResult({ ...data, matches: unique.map((m, i) => ({ ...m, rank: i + 1 })) })
        setFocused(undefined)
      } else {
        setFocused(undefined)
        setHistory((prev) => [
          ...prev,
          {
            user: chat ? action.message : (action.label ?? 'Cập nhật bộ lọc'),
            answer: data.answer,
          },
        ])
        setResult(data)
      }
      if (chat) setDraft('')
    } catch (err) {
      if (sequence.current === id) setFailure({ action, error: message(err) })
    } finally {
      if (sequence.current === id) setPending(undefined)
    }
  }

  function clear() {
    sequence.current++
    setPending(undefined)
    setFocused(undefined)
    setDraft('')
    setResult(undefined)
    setHistory([])
    setFailure(undefined)
  }

  function removeListing(id: number) {
    setResult(
      (old) =>
        old && {
          ...old,
          total: Math.max(0, old.total - 1),
          matches: old.matches
            .filter((m) => m.listing.id !== id)
            .map((m, i) => ({ ...m, rank: i + 1 })),
        },
    )
  }

  return {
    active,
    setActive,
    draft,
    setDraft,
    history,
    pending,
    result,
    failure,
    run,
    clear,
    removeListing,
    focused,
    setFocused,
  }
}

export type Assistant = ReturnType<typeof useRentalAssistant>
