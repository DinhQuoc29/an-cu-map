import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import CompareSheet from '@/components/report/CompareSheet'
import type { SavedHome } from '@/hooks/useSavedHomes'

afterEach(() => vi.unstubAllGlobals())

function compare(prices: string[], withDestination = false) {
  const homes: SavedHome[] = prices.map((price, i) => ({
    id: String(i), label: `Nhà ${i + 1}`, price, lat: 21 + i / 10, lng: 105.8, status: 'considering', notes: '',
  }))
  const client = new QueryClient()
  render(
    <QueryClientProvider client={client}>
      <CompareSheet homes={homes} locations={homes} mode="auto"
        destination={withDestination ? { label: 'Công ty', lat: 21.02, lng: 105.82 } : null}
        onMode={vi.fn()} onDestination={vi.fn()} onRemove={vi.fn()} onClose={vi.fn()} onAddHome={vi.fn()} />
    </QueryClientProvider>,
  )
}

function row(name: RegExp) {
  return within(screen.getByRole('row', { name }))
}

it('shows only comparable advantages, including ties, and separates current AQI from long-term PM2.5', async () => {
  vi.stubGlobal('fetch', vi.fn((input: string) => {
    const url = new URL(input, window.location.origin)
    const first = url.searchParams.get('lat') === '21'
    if (url.pathname.endsWith('/current')) {
      return Promise.resolve(Response.json({ value: first ? 70 : 100, updatedAt: '2026-12-17T05:00:00Z' }))
    }
    return Promise.resolve(Response.json({
      airQuality: { pm25: { value: first ? 30 : 25 } },
      amenities: { accessScore: 80 },
      commute: [{ mode: 'auto', durationS: first ? 600 : 900, distanceM: 4500 }],
    }))
  }))
  compare(['8 triệu/tháng', '7 triệu/tháng', '7 triệu/tháng'], true)
  await screen.findByText('70 US AQI')
  await screen.findByText('10 phút')
  expect(row(/Giá thuê/).getAllByText('Ưu thế')).toHaveLength(2)
  expect(row(/Thời gian di chuyển/).getByRole('cell', { name: /Ưu thế/ })).toHaveTextContent('10 phút')
  expect(row(/Điểm tiện ích/).queryByText('Ưu thế')).toBeNull()
  expect(row(/PM2.5/).getAllByText('Ưu thế')).toHaveLength(2)
  expect(row(/AQI hiện tại/).queryByText('Ưu thế')).toBeNull()
})

it('keeps missing prices and mixed transactions neutral and retries current air independently', async () => {
  let failed = true
  vi.stubGlobal('fetch', vi.fn((input: string) => {
    if (!input.startsWith('/api/air-quality/current')) return Promise.resolve(Response.json({ amenities: { accessScore: 0 } }))
    if (failed && input.includes('lat=21&')) return Promise.resolve(new Response(null, { status: 503 }))
    return Promise.resolve(Response.json({ value: 60, updatedAt: '2026-12-17T05:00:00Z' }))
  }))
  compare(['Bán 2 tỷ', '7 triệu/tháng', ''])
  await screen.findByText('Chưa tải được AQI')
  expect(row(/Giá thuê/).getByText('Chưa nhập giá')).toBeInTheDocument()
  expect(row(/Giá thuê/).queryByText('Ưu thế')).toBeNull()
  expect(row(/Điểm tiện ích/).getAllByText('0/100')).toHaveLength(3)
  expect(screen.queryByText('Thời gian di chuyển')).toBeNull()
  failed = false
  fireEvent.click(screen.getByRole('button', { name: 'Tải lại' }))
  await waitFor(() => expect(screen.getAllByText('60 US AQI')).toHaveLength(3))
})
