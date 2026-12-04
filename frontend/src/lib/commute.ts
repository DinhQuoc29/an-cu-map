import type { TravelMode } from '@/api/types'

/** Thứ tự hiển thị và đường dẫn icon PNG cho từng phương tiện di chuyển */
export const TRAVEL_MODES: { key: TravelMode; imageSrc: string }[] = [
  { key: 'motor_scooter', imageSrc: '/motorbike.png' },
  { key: 'auto', imageSrc: '/car.png' },
  { key: 'bicycle', imageSrc: '/bicycle.png' },
  { key: 'pedestrian', imageSrc: '/walk.png' },
]

export const TRAVEL_MODE_ICONS: Record<TravelMode, string> = {
  motor_scooter: '/motorbike.png',
  auto: '/car.png',
  bicycle: '/bicycle.png',
  pedestrian: '/walk.png',
}
