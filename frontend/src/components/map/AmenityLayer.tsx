import { useState, type CSSProperties } from 'react'
import { Marker, Popup } from 'react-map-gl/maplibre'
import type { AmenityItem, AmenityCategory } from '@/api/types'
import { vi } from '@/lib/i18n'
import { formatDistance } from '@/lib/geo'
import { ALL_AMENITY_CATEGORIES, AMENITY_CATEGORY_META } from '@/lib/amenities'
import AmenityIcon from '@/components/common/AmenityIcon'

interface AmenityLayerProps {
  items: AmenityItem[]
}

/**
 * Vẽ các tiện ích lên bản đồ bằng marker + filter theo loại + popup chi tiết.
 */
export default function AmenityLayer({ items }: AmenityLayerProps) {
  const [enabled, setEnabled] = useState<Set<AmenityCategory>>(
    () => new Set(ALL_AMENITY_CATEGORIES),
  )
  const [openId, setOpenId] = useState<number | null>(null)

  const toggle = (cat: AmenityCategory) => {
    setEnabled((prev) => {
      const next = new Set(prev)
      if (next.has(cat)) next.delete(cat)
      else next.add(cat)
      return next
    })
  }

  const visible = items.filter((i) => enabled.has(i.category))
  const openItem = visible.find((item) => item.id === openId)
  const counts = ALL_AMENITY_CATEGORIES.reduce<Record<AmenityCategory, number>>(
    (acc, cat) => {
      acc[cat] = items.filter((item) => item.category === cat).length
      return acc
    },
    { fuel: 0, hospital: 0, clinic: 0, school: 0, market: 0, supermarket: 0 },
  )

  return (
    <>
      {/* Bộ lọc tiện ích nổi trên bản đồ (trên bottom sheet) */}
      <div className="amenity-filters">
        {ALL_AMENITY_CATEGORIES.map((cat) => {
          const isOn = enabled.has(cat)
          const meta = AMENITY_CATEGORY_META[cat]
          return (
            <button
              key={cat}
              type="button"
              aria-pressed={isOn}
              onClick={() => toggle(cat)}
              style={isOn ? { borderColor: meta.color } : undefined}
              className={
                'amenity-filter-chip' +
                (isOn ? ' amenity-filter-chip--on' : ' opacity-70')
              }
            >
              <AmenityIcon category={cat} size="sm" className={isOn ? '' : 'grayscale opacity-60'} />
              <span>{vi.amenity.categories[cat]}</span>
              {counts[cat] > 0 && (
                <span className={`rounded-full px-1.5 text-[10px] font-semibold ${isOn ? 'bg-slate-100 text-slate-700' : 'bg-slate-200/70 text-slate-500'}`}>
                  {counts[cat]}
                </span>
              )}
            </button>
          )
        })}
      </div>

      {/* Marker tiện ích */}
      {visible.map((item) => {
        const meta = AMENITY_CATEGORY_META[item.category]
        return (
          <Marker
            key={item.id}
            longitude={item.lng}
            latitude={item.lat}
            anchor="bottom"
          >
            <button
              type="button"
              className="amenity-marker"
              style={{ '--dot': meta.color } as CSSProperties}
              onClick={(event) => {
                event.preventDefault()
                event.stopPropagation()
                setOpenId((currentId) => currentId === item.id ? null : item.id)
              }}
              aria-label={item.name ?? vi.amenity.categories[item.category]}
              aria-expanded={openId === item.id}
            >
              <AmenityIcon category={item.category} size="md" />
            </button>
          </Marker>
        )
      })}

      {openItem && (
        <Popup
          longitude={openItem.lng}
          latitude={openItem.lat}
          anchor="bottom"
          offset={12}
          closeOnClick={false}
          onClose={() => setOpenId(null)}
        >
          <div className="amenity-popup" onClick={(event) => event.stopPropagation()}>
            <div className="flex items-center gap-1.5">
              <AmenityIcon category={openItem.category} size="sm" />
              <strong className="text-slate-900">{openItem.name ?? vi.amenity.categories[openItem.category]}</strong>
            </div>
            <div className="mt-1 flex items-center gap-1.5">
              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">
                {vi.amenity.categories[openItem.category]}
              </span>
              <span className="font-mono text-[11px] font-semibold text-primary-700">
                {formatDistance(openItem.distanceM)}
              </span>
            </div>
            {openItem.address ? (
              <span className="amenity-popup__address">{openItem.address}</span>
            ) : (
              <span className="amenity-popup__address amenity-popup__address--missing">
                {vi.amenity.addressUnavailable}
              </span>
            )}
          </div>
        </Popup>
      )}
    </>
  )
}
