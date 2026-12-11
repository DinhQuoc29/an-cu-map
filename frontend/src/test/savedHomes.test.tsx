import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { LatLng } from '@/lib/geo'
import MapPage from '@/pages/MapPage'

vi.mock('@/components/map/MapCanvas', () => ({
  default: ({ onLocationSelect }: { onLocationSelect: (point: LatLng) => void }) => (
    <>
      <button type="button" onClick={() => onLocationSelect({ lat: 21.03, lng: 105.85 })}>Điểm A</button>
      <button type="button" onClick={() => onLocationSelect({ lat: 21.04, lng: 105.86 })}>Điểm B</button>
    </>
  ),
}))

beforeEach(() => {
  localStorage.clear()
  vi.stubGlobal('fetch', vi.fn((input: string) => {
    if (input.startsWith('/api/flood/reports')) return Promise.resolve(Response.json([]))
    if (input.startsWith('/api/air-quality/current')) return Promise.resolve(new Response(null, { status: 204 }))
    if (input.startsWith('/api/v1/flood/assessment')) {
      return Promise.resolve(Response.json({ nearbyPointsCount: 0, evidence: [], radiusM: 500 }))
    }
    return Promise.resolve(Response.json({ items: [], amenities: null, floodRisk: null, airQuality: null, commute: null }))
  }))
})

afterEach(() => {
  vi.unstubAllGlobals()
  localStorage.clear()
})

function openMap() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(<QueryClientProvider client={client}><MapPage /></QueryClientProvider>)
}

function clickButton(name: string | RegExp) {
  fireEvent.click(screen.getByRole('button', { name }))
}

it('saves homes across page loads and supports editing, reopening, comparing and deleting', async () => {
  const first = openMap()
  await screen.findByRole('button', { name: 'Điểm A' })
  clickButton('Điểm A')
  clickButton('Lưu vị trí')
  fireEvent.change(screen.getByLabelText('Tên địa điểm'), { target: { value: 'Nhà A' } })
  fireEvent.change(screen.getByLabelText('Giá thuê hoặc giá bán'), { target: { value: '8 triệu/tháng' } })
  fireEvent.change(screen.getByLabelText('Ghi chú'), { target: { value: 'Có ban công' } })
  fireEvent.change(screen.getByLabelText('Trạng thái'), { target: { value: 'visited' } })
  clickButton('Lưu')
  first.unmount()

  const restored = openMap()
  clickButton('Nhà đã lưu (1)')
  expect(screen.getByText('8 triệu/tháng')).toBeInTheDocument()
  expect(screen.getByText('Có ban công')).toBeInTheDocument()
  expect(screen.getByText('Đã đi xem')).toBeInTheDocument()
  clickButton('Sửa thông tin nhà')
  fireEvent.change(screen.getByLabelText('Tên địa điểm'), { target: { value: 'Nhà A đã xem' } })
  clickButton('Lưu')
  clickButton('Xem vị trí')
  expect(screen.getByRole('heading', { name: 'Nhà A đã xem' })).toBeInTheDocument()

  clickButton('Điểm B')
  clickButton('Lưu vị trí')
  fireEvent.change(screen.getByLabelText('Tên địa điểm'), { target: { value: 'Nhà B' } })
  clickButton('Lưu')
  screen.getAllByRole('checkbox', { name: 'Chọn để so sánh' }).forEach(checkbox => fireEvent.click(checkbox))
  clickButton(/So sánh.*2/)
  expect(screen.getByRole('columnheader', { name: /Nhà A đã xem/ })).toBeInTheDocument()
  expect(screen.getByRole('columnheader', { name: /Nhà B/ })).toBeInTheDocument()

  clickButton('Đóng')
  clickButton('Nhà đã lưu (2)')
  clickButton('Xóa Nhà A đã xem')
  restored.unmount()
  openMap()
  clickButton('Nhà đã lưu (1)')
  expect(screen.queryByText('Nhà A đã xem')).not.toBeInTheDocument()
  expect(screen.getByText('Nhà B')).toBeInTheDocument()
})
