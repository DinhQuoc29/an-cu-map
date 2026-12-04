import type { AmenityCategory } from '@/api/types'
import { AMENITY_CATEGORY_META } from '@/lib/amenities'

interface AmenityIconProps {
  category: AmenityCategory
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

const SIZE_CLASSES: Record<NonNullable<AmenityIconProps['size']>, { img: string; emoji: string }> = {
  sm: { img: 'w-3.5 h-3.5', emoji: 'text-xs leading-none' },
  md: { img: 'w-[18px] h-[18px]', emoji: 'text-base leading-none' },
  lg: { img: 'w-5 h-5', emoji: 'text-base leading-none' },
}

/**
 * Hiển thị icon của tiện ích: dùng ảnh PNG tùy chỉnh khi có, fallback sang emoji.
 */
export default function AmenityIcon({ category, size = 'md', className = '' }: AmenityIconProps) {
  const meta = AMENITY_CATEGORY_META[category]
  const sizeClass = SIZE_CLASSES[size]

  if (meta.imageSrc) {
    return (
      <img
        src={meta.imageSrc}
        alt=""
        aria-hidden="true"
        className={`inline-block object-contain flex-shrink-0 ${sizeClass.img} ${className}`.trim()}
      />
    )
  }

  return (
    <span
      aria-hidden="true"
      className={`inline-flex items-center justify-center flex-shrink-0 ${sizeClass.emoji} ${className}`.trim()}
    >
      {meta.emoji}
    </span>
  )
}
