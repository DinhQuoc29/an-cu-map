import type { CommunityFloodReport, FloodSeverity } from './types'
import type { LatLng } from '@/lib/geo'
import { vi } from '@/lib/i18n'

const endpoint = '/api/flood/reports'
const visitorKey = 'an-cu-flood-visitor'
let visitor: string | undefined

function visitorHeader() {
  if (!visitor) {
    const id = Array.from(crypto.getRandomValues(new Uint8Array(16)), byte =>
      byte.toString(16).padStart(2, '0')).join('')
    const generated = `${id.slice(0, 8)}-${id.slice(8, 12)}-${id.slice(12, 16)}-${id.slice(16, 20)}-${id.slice(20)}`
    try {
      const stored = localStorage.getItem(visitorKey)
      visitor = stored && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(stored) ? stored : generated
      localStorage.setItem(visitorKey, visitor)
    } catch {
      visitor = generated
    }
  }
  return { 'X-Flood-Visitor': visitor }
}

async function readJson<T>(response: Response): Promise<T> {
  if (response.status === 429) throw new Error(vi.communityFlood.limit)
  if (response.status === 404) throw new Error(vi.communityFlood.expired)
  if (!response.ok) throw new Error(vi.communityFlood.error)
  return await response.json() as T
}

export async function fetchCommunityFlood(location: LatLng, signal?: AbortSignal) {
  const params = new URLSearchParams({ lat: String(location.lat), lng: String(location.lng) })
  return readJson<CommunityFloodReport[]>(await fetch(`${endpoint}?${params.toString()}`, {
    signal, headers: visitorHeader(),
  }))
}

export async function submitCommunityFlood(input: LatLng & { severity: FloodSeverity; depthCm: number | null }) {
  return readJson<CommunityFloodReport>(await fetch(endpoint, {
    method: 'POST', headers: { ...visitorHeader(), 'Content-Type': 'application/json' }, body: JSON.stringify(input),
  }))
}

export async function confirmCommunityFlood(id: number) {
  return readJson<CommunityFloodReport>(await fetch(`${endpoint}/${id}/confirm`, {
    method: 'POST', headers: visitorHeader(),
  }))
}
