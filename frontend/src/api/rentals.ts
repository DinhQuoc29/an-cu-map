import { rentalLabels as t } from '@/lib/rentalLabels'
import type { LatLng } from '@/lib/geo'

export const kinds = { ROOM: t.room, APARTMENT: t.apartment, HOUSE: t.house }
export const roles = { OWNER: t.owner, MANAGER: t.manager }
export interface Publisher {
  id: number
  username: string
  displayName: string
  role: keyof typeof roles
}

export interface Rental extends LatLng {
  demo: boolean
  id: number
  title: string
  kind: keyof typeof kinds
  address: string
  rent: number
  area: number
  phone: string
  description: string
  photos: number[]
  available: boolean
  updatedAt: string
  displayName: string
  role: Publisher['role']
}

export type RentalPoint = Pick<Rental, 'id' | 'lat' | 'lng' | 'rent'>

export const photoUrl = (id: number) => `/api/rentals/photos/${id}`
export const price = (rent: number) => rent.toLocaleString('vi-VN') + ' ' + t.unit

export class RentalError extends Error {
  constructor(public status: number, detail: string) { super(detail) }
}

export async function rentalApi<T = void>(path: string, method = 'GET', body?: FormData | object): Promise<T> {
  const multipart = body instanceof FormData
  const response = await fetch('/api/rentals' + path, {
    method, cache: 'no-store',
    headers: { 'X-AnCu-Request': '1', ...(body && !multipart ? { 'Content-Type': 'application/json' } : {}) },
    body: multipart ? body : JSON.stringify(body),
  })
  if (!response.ok) {
    const problem = await response.json().catch(() => null) as { detail?: string } | null
    throw new RentalError(response.status, problem?.detail ?? (response.status === 413 ? t.tooLarge : t.requestError))
  }
  const text = await response.text()
  return (text ? JSON.parse(text) : null) as T
}

export function message(error: unknown) {
  return error instanceof Error && !(error instanceof TypeError) ? error.message : t.connectionError
}
