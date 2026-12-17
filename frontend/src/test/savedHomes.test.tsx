import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { LatLng } from '@/lib/geo'
import type { SavedHome } from '@/hooks/useSavedHomes'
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
  // jsdom does not implement scrolling.
  HTMLElement.prototype.scrollIntoView = vi.fn()
  localStorage.clear()
  vi.stubGlobal('fetch', vi.fn((input: string) => {
    if (input.startsWith('/api/air-quality/current')) return Promise.resolve(new Response(null, { status: 204 }))
    if (input.startsWith('/api/geocode/reverse')) return Promise.resolve(new Response(null, { status: 204 }))
    if (input.startsWith('/api/v1/flood/assessment')) {
      return Promise.resolve(Response.json({ nearbyPointsCount: 0, evidence: [], radiusM: 500 }))
    }
    return Promise.resolve(Response.json({ items: [], amenities: null, floodRisk: null, airQuality: null, commute: null }))
  }))
})

afterEach(() => {
  Reflect.deleteProperty(HTMLElement.prototype, 'scrollIntoView')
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
  expect(screen.queryByRole('button', { name: 'Thêm vào so sánh' })).not.toBeInTheDocument()
  clickButton('Lưu vị trí')
  clickButton('Đóng')
  clickButton('Nhà đã lưu (1)')
  clickButton(/Tùy chọn cho 21.03000/)
  clickButton('Sửa thông tin nhà')
  fireEvent.change(screen.getByLabelText('Tên địa điểm'), { target: { value: 'Nhà A' } })
  fireEvent.change(screen.getByLabelText('Giá thuê hoặc giá bán'), { target: { value: '8 triệu/tháng' } })
  fireEvent.change(screen.getByLabelText('Ghi chú'), { target: { value: 'Có ban công' } })
  fireEvent.click(screen.getByRole('radio', { name: 'Đã đi xem' }))
  clickButton('Lưu thay đổi')
  clickButton('Đóng')
  first.unmount()

  const restored = openMap()
  clickButton('Nhà đã lưu (1)')
  expect(screen.getByText('8 triệu/tháng')).toBeInTheDocument()
  expect(screen.getByText('Có ban công')).toBeInTheDocument()
  expect(screen.getByText('Đã đi xem')).toBeInTheDocument()
  clickButton('Tùy chọn cho Nhà A')
  clickButton('Sửa thông tin nhà')
  fireEvent.change(screen.getByLabelText('Tên địa điểm'), { target: { value: 'Nhà A đã xem' } })
  clickButton('Lưu thay đổi')
  clickButton('Xem vị trí')
  expect(screen.getByRole('heading', { name: 'Báo cáo vị trí' })).toBeInTheDocument()

  clickButton('Điểm B')
  clickButton('Lưu vị trí')
  clickButton('Đóng')
  clickButton('Nhà đã lưu (2)')
  clickButton(/Tùy chọn cho 21.04000/)
  clickButton('Sửa thông tin nhà')
  fireEvent.change(screen.getByLabelText('Tên địa điểm'), { target: { value: 'Nhà B' } })
  clickButton('Lưu thay đổi')
  screen.getAllByRole('checkbox', { name: /Chọn để so sánh/ }).forEach(checkbox => fireEvent.click(checkbox))
  clickButton(/So sánh.*2/)
  expect(screen.getByRole('columnheader', { name: /Nhà A đã xem/ })).toBeInTheDocument()
  expect(screen.getByRole('columnheader', { name: /Nhà B/ })).toBeInTheDocument()

  clickButton(/Chọn thêm trong Nhà đã lưu/)
  expect(screen.getByRole('heading', { name: 'Nhà đã lưu' })).toBeInTheDocument()
  clickButton(/So sánh.*2/)
  clickButton('Bỏ vị trí Nhà A đã xem')
  await waitFor(() => expect(screen.getByRole('heading', { name: 'Nhà đã lưu' })).toBeInTheDocument())
  clickButton('Tùy chọn cho Nhà A đã xem')
  clickButton('Xóa')
  clickButton('Hủy')
  expect(screen.getByText('Nhà A đã xem')).toBeInTheDocument()
  clickButton('Tùy chọn cho Nhà A đã xem')
  clickButton('Xóa')
  clickButton('Xóa Nhà A đã xem')
  restored.unmount()
  openMap()
  clickButton('Nhà đã lưu (1)')
  expect(screen.queryByText('Nhà A đã xem')).not.toBeInTheDocument()
  expect(screen.getByText('Nhà B')).toBeInTheDocument()
})

it('compares at most three saved homes and returns to the list when a selected home disappears', async () => {
  const homes: SavedHome[] = [1, 2, 3, 4].map(index => ({
    id: `${(21.03 + index / 1000).toFixed(6)},105.850000`,
    lat: 21.03 + index / 1000,
    lng: 105.85,
    label: `Nhà ${index}`,
    price: '',
    notes: '',
    status: 'considering',
  }))
  const storageKey = 'an-cu-map.saved-homes.v1'
  localStorage.setItem(storageKey, JSON.stringify(homes))

  const view = openMap()
  clickButton('Nhà đã lưu (4)')
  const choices = screen.getAllByRole('checkbox', { name: /Chọn để so sánh/ })
  choices.slice(0, 3).forEach(choice => fireEvent.click(choice))
  expect(choices[3]).toBeDisabled()
  clickButton(/So sánh.*3/)
  expect(screen.queryByRole('button', { name: /Chọn thêm trong Nhà đã lưu/ })).not.toBeInTheDocument()

  clickButton('Bỏ vị trí Nhà 1')
  expect(screen.getByRole('columnheader', { name: /Nhà 2/ })).toBeInTheDocument()
  const remaining = homes.filter(home => home.label !== 'Nhà 2')
  localStorage.setItem(storageKey, JSON.stringify(remaining))
  fireEvent(window, new StorageEvent('storage', { key: storageKey, storageArea: localStorage }))
  await waitFor(() => expect(screen.getByRole('heading', { name: 'Nhà đã lưu' })).toBeInTheDocument())
  expect(screen.getByRole('button', { name: /So sánh/ })).toBeDisabled()
  expect(screen.getByText('Đã chọn 1/3')).toBeInTheDocument()
  clickButton('Bỏ chọn tất cả')
  expect(screen.queryByRole('button', { name: /So sánh/ })).not.toBeInTheDocument()
  expect(screen.getAllByRole('article')).toHaveLength(3)
  fireEvent.click(screen.getByRole('checkbox', { name: /Nhà 3/ }))

  view.unmount()
  openMap()
  clickButton('Nhà đã lưu (3)')
  expect(screen.getAllByRole('checkbox', { name: /Chọn để so sánh/ }).every(choice => !(choice as HTMLInputElement).checked)).toBe(true)
})
