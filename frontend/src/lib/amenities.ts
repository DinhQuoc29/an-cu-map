import type { AmenityCategory } from '@/api/types'

export interface AmenityCategoryMeta {
  color: string
  imageSrc?: string
  emoji: string
}

/** Màu viền marker và icon (ảnh PNG tùy chỉnh hoặc emoji) cho từng loại tiện ích */
export const AMENITY_CATEGORY_META: Record<AmenityCategory, AmenityCategoryMeta> = {
  fuel: { color: '#7c3aed', imageSrc: '/gas-pump.png', emoji: '⛽' },
  hospital: { color: '#dc2626', imageSrc: '/hospital.png', emoji: '🏥' },
  clinic: { color: '#ea580c', emoji: '🩺' },
  school: { color: '#2563eb', imageSrc: '/school.png', emoji: '🏫' },
  market: { color: '#16a34a', emoji: '🛒' },
  supermarket: { color: '#0891b2', emoji: '🏪' },
}

export const ALL_AMENITY_CATEGORIES = Object.keys(AMENITY_CATEGORY_META) as AmenityCategory[]
