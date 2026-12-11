/**
 * Kiểu dữ liệu API — khớp với DTO backend (vn.ancu).
 * Cập nhật file này mỗi khi đổi API backend.
 *
 * Tọa độ API: lat, lng (WGS84) — nhất quán với backend.
 */

// ─── Chung ──────────────────────────────────────────────────────────────────

export type SourceType =
  | 'OBSERVED'
  | 'MODELED'
  | 'HISTORICAL'
  | 'USER_REPORTED'
  | 'VERIFIED'

/** Một trường dữ liệu kèm nguồn và độ tin cậy — khớp DataField<T> Java */
export interface DataField<T> {
  value: T
  unit: string
  sourceType: SourceType
  sourceName: string
  confidence: number | null   // 0.0–1.0, null = không xác định
  updatedAt: string           // ISO 8601
}

// ─── Geocoding (Photon qua /api/geocode) ────────────────────────────────────

export interface GeocodeResult {
  placeId: string
  displayName: string
  lat: number
  lng: number
  boundingBox?: [number, number, number, number] // [minLat, maxLat, minLng, maxLng]
}

// ─── Amenity ────────────────────────────────────────────────────────────────

export type AmenityCategory =
  | 'hospital'
  | 'clinic'
  | 'school'
  | 'market'
  | 'supermarket'
  | 'fuel'

export interface AmenityItem {
  id: number
  category: AmenityCategory
  subcategory: string | null
  name: string | null
  address: string | null
  lat: number
  lng: number
  distanceM: number
}

export interface AmenitiesResponse {
  items: AmenityItem[]
  radiusM: number
  accessScore?: number | null
  categoryStats?: AmenityCategoryStats[]
}

export interface AmenityCategoryStats {
  category: AmenityCategory
  count: number
  nearestDistanceM: number | null
}

// ─── Air Quality ─────────────────────────────────────────────────────────────

export interface CurrentAirQuality {
  aqi: DataField<number> | null
  pm10: DataField<number> | null
}

export interface AirQualityResponse {
  pm25: DataField<number>
  nearestStationKm: number | null   // khoảng cách trạm đo gần nhất (km), null = mô hình
  periodStart?: string | null
  periodEnd?: string | null
  validHours?: number
  expectedHours?: number
}

// ─── Flood ───────────────────────────────────────────────────────────────────

export type FloodSeverity = 1 | 2 | 3 | 4 | 5

export interface FloodRiskResponse {
  riskScore: DataField<FloodSeverity> | null
  nearbyPointsCount: number
  evidence: FloodEvidence[]
  assessmentStatus: 'INSUFFICIENT_DATA' | 'HISTORICAL_EVIDENCE'
  radiusM: number
  model?: FloodModelAssessment | null
}

export interface FloodModelAssessment {
  version: string
  availability: 'AVAILABLE' | 'TERRAIN_UNAVAILABLE' | 'RAIN_UNAVAILABLE' | 'INPUTS_UNAVAILABLE'
  terrain: { localMedianM: number; surroundingMedianM: number; relativeLowM: number; importedAt: string } | null
  rain: { past24hMm: number; forecast6hMm: number; forecastPeak1hMm: number; windowStart: string; fetchedAt: string; validUntil: string } | null
  historicalEventDays: number
  alerts: FloodAlert[]
}

export interface FloodAlert {
  type: 'RAIN_SIGNAL' | 'FLOOD_WATCH' | 'COMMUNITY_VERIFIED'
  sourceType: 'MODELED' | 'VERIFIED'
  validUntil: string
  reportCount: number | null
}

export interface FloodEvidence {
  lat?: number | null
  lng?: number | null
  id: number
  locationLabel: string
  eventDate: string
  sourceName: string
  sourceUrl: string
  depthCm: number | null
  locationPrecisionM: number | null
  distanceM: number
}

export interface CommunityFloodReport {
  id: number
  lat: number
  lng: number
  severity: FloodSeverity
  depthCm: number | null
  createdAt: string
  expiresAt: string
  confirmCount: number
  status: 'PENDING' | 'VERIFIED'
  canConfirm: boolean
}

// ─── Routing ─────────────────────────────────────────────────────────────────

export type TravelMode = 'motor_scooter' | 'auto' | 'bicycle' | 'pedestrian'

export interface CommuteDestination {
  lat: number
  lng: number
  label: string
}

export interface RouteResult {
  mode: TravelMode
  durationS: number
  distanceM: number
  /** Luôn true — Valhalla không tính kẹt xe */
  idealOnly: true
  /** Tuyến đường do Valhalla trả về dưới dạng polyline6. */
  shape?: string | null
}

// ─── Report (tổng hợp) ───────────────────────────────────────────────────────

export interface ReportParams {
  lat: number
  lng: number
  destLat?: number
  destLng?: number
  mode?: TravelMode
}

export interface LocationReport {
  lat: number
  lng: number
  amenities: AmenitiesResponse | null
  airQuality: AirQualityResponse | null
  floodRisk: FloodRiskResponse | null
  commute: RouteResult[] | null
}
