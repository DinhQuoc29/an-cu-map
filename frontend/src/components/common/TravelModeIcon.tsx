import type { TravelMode } from '@/api/types'
import { TRAVEL_MODE_ICONS } from '@/lib/commute'

interface TravelModeIconProps {
  mode: TravelMode
  size?: 'xs' | 'sm' | 'md'
  inverted?: boolean
  className?: string
}

const SIZE_CLASSES: Record<NonNullable<TravelModeIconProps['size']>, string> = {
  xs: 'w-3.5 h-3.5',
  sm: 'w-4 h-4',
  md: 'w-5 h-5',
}

/**
 * Hiển thị icon phương tiện di chuyển từ ảnh PNG.
 */
export default function TravelModeIcon({
  mode,
  size = 'sm',
  inverted = false,
  className = '',
}: TravelModeIconProps) {
  return (
    <img
      src={TRAVEL_MODE_ICONS[mode]}
      alt=""
      aria-hidden="true"
      className={`inline-block object-contain flex-shrink-0 ${SIZE_CLASSES[size]} ${
        inverted ? 'brightness-0 invert' : 'opacity-85'
      } ${className}`.trim()}
    />
  )
}
