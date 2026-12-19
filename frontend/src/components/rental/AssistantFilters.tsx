import { kinds } from '@/api/rentals'
import type { Assistant, Criteria } from '@/hooks/useRentalAssistant'
import { vi } from '@/lib/i18n'
import { formatDistance } from '@/lib/geo'
import HomeIcon from '../report/HomeIcon'

const names: Record<string, string> = {
  washer: 'Máy giặt',
  balcony: 'Ban công',
  loft: 'Gác lửng',
  kitchen: 'Bếp',
  furnished: 'Nội thất',
  fridge: 'Tủ lạnh',
  ac: 'Điều hòa',
  desk: 'Bàn làm việc',
  window: 'Cửa sổ',
  privateBath: 'Vệ sinh riêng',
  price: 'Giá rẻ',
  area: 'Rộng',
  travel: 'Gần điểm đến',
  amenities: 'Tiện ích',
  features: 'Đặc điểm phòng',
}

function filters(c: Criteria) {
  const list: [string, Partial<Criteria>][] = []
  const money = (rent: number) => (rent / 1e6).toLocaleString('vi-VN') + ' triệu'
  if (c.kind) list.push([kinds[c.kind], { kind: null }])
  if (c.district) list.push([c.district, { district: null }])
  if (c.minRent) list.push(['Từ ' + money(c.minRent), { minRent: null }])
  if (c.maxRent)
    list.push([(c.below ? 'Dưới ' : 'Tối đa ') + money(c.maxRent), { maxRent: null, below: false }])
  if (c.minArea)
    list.push([
      (c.above ? 'Trên ' : 'Từ ') + String(c.minArea) + ' m²',
      { minArea: null, above: false },
    ])
  if (c.maxArea) list.push(['Tối đa ' + String(c.maxArea) + ' m²', { maxArea: null }])
  if (c.destination)
    list.push([
      c.destination,
      {
        destination: null,
        mode: null,
        minutes: null,
        radiusM: null,
        priorities: c.priorities.filter((p) => p !== 'travel'),
      },
    ])
  if (c.mode)
    list.push([
      vi.commute.modes[c.mode] +
        (c.minutes ? (c.under ? ' < ' : ' ≤ ') + String(c.minutes) + ' phút' : ''),
      { mode: null, minutes: null, under: false },
    ])
  if (c.radiusM) list.push(['Trong ' + formatDistance(c.radiusM), { radiusM: null }])
  if (c.amenityRadiusM)
    list.push(['Tiện ích ≤ ' + formatDistance(c.amenityRadiusM), { amenityRadiusM: null }])
  for (const a of c.amenities)
    list.push([
      vi.amenity.categories[a],
      {
        amenities: c.amenities.filter((v) => v !== a),
        amenityRadiusM: c.amenities.length === 1 ? null : c.amenityRadiusM,
      },
    ])
  for (const key of ['required', 'preferred', 'priorities'] as const) {
    for (const v of c[key])
      list.push([
        (key === 'required' ? '' : 'Ưu tiên ') + (names[v] ?? v),
        { [key]: c[key].filter((i) => i !== v) },
      ])
  }
  if (c.flood) list.push(['Lưu ý ngập', { flood: false }])
  return list
}

export default function AssistantFilters({ assistant }: { assistant: Assistant }) {
  const { result, pending, run } = assistant
  if (!result) return null
  return (
    <div className="flex flex-wrap gap-1.5">
      {filters(result.criteria).map(([name, patch], index) => (
        <button
          type="button"
          key={index}
          disabled={!!pending}
          aria-label={'Bỏ ' + name}
          className="inline-flex min-h-8 items-center gap-1 rounded-full border border-primary-100 bg-primary-50 px-2.5 text-left text-xs font-medium text-primary-800 hover:border-primary-300"
          onClick={() =>
            void run({
              criteria: { ...result.criteria, ...patch },
              offset: 0,
              target: patch.destination === null ? null : result.target,
              label: 'Bỏ ' + name,
            })
          }
        >
          {name}
          <HomeIcon name="close" className="size-3 shrink-0" />
        </button>
      ))}
    </div>
  )
}
