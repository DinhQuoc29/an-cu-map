import { describe, it, expect } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import FloodCard from '@/components/report/FloodCard'
import AirQualityCard from '@/components/report/AirQualityCard'
import AmenityCard from '@/components/report/AmenityCard'
import type { FloodModelAssessment, FloodRiskResponse, AirQualityResponse, AmenitiesResponse } from '@/api/types'

// ─── Helper: bọc component trong QueryClient ─────────────────────────────────

function wrapper({ children }: { children: React.ReactNode }) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>
}

// ─── FloodCard ────────────────────────────────────────────────────────────────

describe('FloodCard', () => {
  it('shows loading', () => {
    render(<FloodCard data={null} isLoading={true} />, { wrapper })
    expect(screen.getByRole('status')).toBeInTheDocument()
  })

  it('does not infer low risk from missing data', () => {
    const data: FloodRiskResponse = { riskScore: null, nearbyPointsCount: 0, evidence: [], assessmentStatus: 'INSUFFICIENT_DATA', radiusM: 500 }
    render(<FloodCard data={data} isLoading={false} />, { wrapper })
    expect(screen.getByText(/Chưa có ghi nhận đã kiểm tra/)).toBeInTheDocument()
    expect(screen.getByText(/Dữ liệu lịch sử chưa đầy đủ/)).toBeInTheDocument()
    expect(screen.queryByText('1/5')).not.toBeInTheDocument()
  })

  it('shows source links and dates for historical evidence', () => {
    const data: FloodRiskResponse = { riskScore: null, nearbyPointsCount: 1, assessmentStatus: 'HISTORICAL_EVIDENCE', radiusM: 500,
      evidence: [{ id: 1, locationLabel: 'Tạ Hiện', eventDate: '2024-08-13', sourceName: 'VnExpress', sourceUrl: 'https://vnexpress.net/event.html', depthCm: 50, locationPrecisionM: 100, distanceM: 50 }] }
    render(<FloodCard data={data} isLoading={false} />, { wrapper })
    expect(screen.getByRole('link', { name: 'Xem nguồn' })).toHaveAttribute('href', 'https://vnexpress.net/event.html')
    expect(screen.getByText(/2024-08-13/)).toBeInTheDocument()
    expect(screen.getByText(/50 cm/)).toBeInTheDocument()
  })

  it('hides expired modeled signals while retaining active community alerts', () => {
    const timestamp = '2026-10-01T08:00:00Z'
    const activeUntil = '2100-01-01T00:00:00Z'
    const expiredAt = '2000-01-01T00:00:00Z'
    const rain = { past24hMm: 75, forecast6hMm: 30, forecastPeak1hMm: 15,
      windowStart: timestamp, fetchedAt: timestamp, validUntil: activeUntil }
    const model: FloodModelAssessment = {
      version: 'hanoi-screening-v1', availability: 'AVAILABLE',
      historicalEventDays: 0, rain,
      terrain: { localMedianM: 5, surroundingMedianM: 8, relativeLowM: 3, importedAt: timestamp },
      alerts: [
        { type: 'FLOOD_WATCH', sourceType: 'MODELED', validUntil: activeUntil, reportCount: null },
        { type: 'COMMUNITY_VERIFIED', sourceType: 'VERIFIED', validUntil: activeUntil, reportCount: 1 },
      ],
    }
    const data: FloodRiskResponse = { riskScore: null, nearbyPointsCount: 0,
      evidence: [], assessmentStatus: 'INSUFFICIENT_DATA', radiusM: 500, model }
    const view = render(<FloodCard data={data} isLoading={false} />, { wrapper })
    expect(screen.queryByText(/\/100/)).not.toBeInTheDocument()
    expect(screen.getByText(/Lưu ý khả năng ngập/)).toBeInTheDocument()

    view.rerender(<FloodCard data={{ ...data, model: { ...model,
      rain: { ...rain, validUntil: expiredAt },
      alerts: model.alerts.map(alert => alert.type === 'FLOOD_WATCH' ? { ...alert, validUntil: expiredAt } : alert),
    } }} isLoading={false} />)
    expect(screen.queryByText(/Lưu ý khả năng ngập/)).not.toBeInTheDocument()
    expect(screen.getByText(/Dữ liệu mưa đang thiếu hoặc đã hết hạn/)).toBeInTheDocument()
    expect(screen.getByText(/Cộng đồng ghi nhận ngập gần đây/)).toBeInTheDocument()
  })
})

// ─── AirQualityCard ───────────────────────────────────────────────────────────

describe('AirQualityCard', () => {
  it('hiển thị spinner khi loading', () => {
    render(<AirQualityCard current={null} data={null} isLoading={true} />, { wrapper })
    expect(screen.getByRole('status')).toBeInTheDocument()
  })

  it('hiển thị PM2.5 và nhãn chất lượng', () => {
    const data: AirQualityResponse = {
      pm25: {
        value: 28.5,
        unit: 'µg/m³',
        sourceType: 'MODELED',
        sourceName: 'Open-Meteo',
        confidence: 0.6,
        updatedAt: new Date().toISOString(),
      },
      nearestStationKm: null,
    }
    render(<AirQualityCard current={null} data={data} isLoading={false} />, { wrapper })
    expect(screen.getByText('28.5')).toBeInTheDocument()
    // "Trung bình" và "Mô hình" xuất hiện nhiều lần — dùng getAllByText
    expect(screen.getByText(/PM2.5 trung bình 365 ngày/)).toBeInTheDocument()
    expect(screen.getAllByText(/mô hình/i).length).toBeGreaterThanOrEqual(1)
  })

  it('shows current temperature beside annual PM2.5 and keeps it when annual data is unavailable', () => {
    const temperature = {
      value: 23.4, unit: '°C', sourceType: 'MODELED' as const,
      sourceName: 'Open-Meteo Forecast', confidence: null, updatedAt: '2026-12-11T01:00:00Z',
    }
    const data: AirQualityResponse = {
      pm25: { value: 28.5, unit: 'µg/m³', sourceType: 'MODELED',
        sourceName: 'Open-Meteo / CAMS Global', confidence: null, updatedAt: '2026-12-11T01:00:00Z' },
      nearestStationKm: null,
    }
    const view = render(<AirQualityCard current={null} data={data} isLoading={false} temperature={temperature} />, { wrapper })
    expect(screen.getByText('Nhiệt độ hiện tại')).toBeInTheDocument()
    expect(screen.getByText('28.5')).toBeInTheDocument()
    expect(screen.getByText('23.4')).toBeInTheDocument()
    expect(screen.getByText('°C')).toBeInTheDocument()
    view.rerender(<AirQualityCard current={null} data={null} isLoading={false} temperature={temperature} />)
    expect(screen.getByText('23.4')).toBeInTheDocument()
    expect(screen.getByText('Chưa tải được PM2.5 trung bình 365 ngày.')).toBeInTheDocument()
  })

  it('hiển thị trung bình năm mà không gán nhãn AQI', () => {
    const data: AirQualityResponse = {
      pm25: { value: 10.0, unit: 'µg/m³', sourceType: 'MODELED', sourceName: 'T', confidence: 0.6, updatedAt: '' },
      nearestStationKm: null,
    }
    render(<AirQualityCard current={null} data={data} isLoading={false} />, { wrapper })
    expect(screen.getByText('10.0')).toBeInTheDocument(); expect(screen.queryByText('Tốt')).not.toBeInTheDocument()
    expect(screen.getByText('Chưa tải được AQI và PM10 hiện tại.')).toBeInTheDocument()
  })

  it('hiển thị US AQI và giờ Việt Nam khi thiếu trung bình năm', () => {
    render(<AirQualityCard data={null} isLoading={false} current={{
      aqi: {
        value: 101, unit: 'US AQI', sourceType: 'MODELED', sourceName: 'Open-Meteo / CAMS Global',
        confidence: null, updatedAt: '2026-12-11T01:00:00Z',
      },
      pm10: null,
    }} />, { wrapper })
    expect(screen.getByText('101')).toBeInTheDocument()
    expect(screen.getByText('US AQI')).toBeInTheDocument()
    expect(screen.getByText('Không tốt cho nhóm nhạy cảm')).toBeInTheDocument()
    expect(screen.getByText(/Chỉ số chất lượng không khí tổng hợp/)).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Open-Meteo/ })).not.toBeInTheDocument()
    expect(screen.queryByText('Mô hình', { exact: true })).not.toBeInTheDocument()
    expect(screen.queryByText(/Ước tính theo ô lưới/)).not.toBeInTheDocument()
    expect(screen.getByText(/08:00.*GMT\+7/)).toBeInTheDocument()
    expect(screen.getByText('Chưa tải được PM2.5 trung bình 365 ngày.')).toBeInTheDocument()
  })

  it('hiển thị nồng độ PM10 khi thiếu AQI', () => {
    render(<AirQualityCard data={null} isLoading={false} current={{
      aqi: null,
      pm10: {
        value: 30.5, unit: 'µg/m³', sourceType: 'MODELED', sourceName: 'Open-Meteo / CAMS Global',
        confidence: null, updatedAt: '2026-12-11T01:00:00Z',
      },
    }} />, { wrapper })
    expect(screen.getByText('PM10 hiện tại')).toBeInTheDocument()
    expect(screen.getByText('30.5')).toBeInTheDocument()
    expect(screen.getByText('µg/m³')).toBeInTheDocument()
    expect(screen.getByText(/Nồng độ bụi có đường kính tối đa 10 µm/)).toBeInTheDocument()
    expect(screen.getByText('Không có dữ liệu')).toBeInTheDocument()
    expect(screen.getByText(/08:00.*GMT\+7/)).toBeInTheDocument()
  })
})

// ─── AmenityCard ──────────────────────────────────────────────────────────────

describe('AmenityCard', () => {
  it('hiển thị "Không tìm thấy" khi items rỗng', () => {
    const data: AmenitiesResponse = { items: [], radiusM: 2000 }
    render(<AmenityCard data={data} isLoading={false} />, { wrapper })
    expect(screen.getByText(/không tìm thấy/i)).toBeInTheDocument()
  })

  it('hiển thị danh sách tiện ích', () => {
    const data: AmenitiesResponse = {
      radiusM: 2000,
      items: [
        { id: 1, category: 'hospital', subcategory: null, name: 'BV Bạch Mai', address: 'Hà Nội', lat: 21.0, lng: 105.8, distanceM: 450 },
        { id: 2, category: 'school', subcategory: null, name: 'Trường THPT', address: null, lat: 21.01, lng: 105.81, distanceM: 800 },
        { id: 3, category: 'fuel', subcategory: null, name: 'Cây xăng Petrolimex', address: null, lat: 21.02, lng: 105.82, distanceM: 300 },
      ],
    }
    const { container } = render(<AmenityCard data={data} isLoading={false} />, { wrapper })
    expect(screen.getByText('BV Bạch Mai')).toBeInTheDocument()
    expect(screen.getByText('450 m')).toBeInTheDocument()
    expect(screen.getByText('Trường THPT')).toBeInTheDocument()
    expect(screen.getByText('800 m')).toBeInTheDocument()
    expect(screen.getByText('Cây xăng Petrolimex')).toBeInTheDocument()

    const srcs = Array.from(container.querySelectorAll('img')).map((img) => img.getAttribute('src'))
    expect(srcs).toEqual(['/hospital.png', '/school.png', '/gas-pump.png'])
  })

  it('hiển thị điểm tiếp cận và lọc theo nhóm tiện ích', () => {
    const data: AmenitiesResponse = {
      radiusM: 2000,
      accessScore: 76,
      categoryStats: [
        { category: 'hospital', count: 1, nearestDistanceM: 450 },
        { category: 'school', count: 1, nearestDistanceM: 800 },
      ],
      items: [
        { id: 1, category: 'hospital', subcategory: null, name: 'BV Bạch Mai', address: 'Giải Phóng', lat: 21.0, lng: 105.8, distanceM: 450 },
        { id: 2, category: 'school', subcategory: null, name: 'Trường THPT', address: null, lat: 21.01, lng: 105.81, distanceM: 800 },
      ],
    }
    render(<AmenityCard data={data} isLoading={false} />, { wrapper })
    expect(screen.getByText('76/100')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /Bệnh viện/i }))
    expect(screen.getByText('BV Bạch Mai')).toBeInTheDocument()
    expect(screen.queryByText('Trường THPT')).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Tất cả' }))
    expect(screen.getByText('Trường THPT')).toBeInTheDocument()
  })
})
