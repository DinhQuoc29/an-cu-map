import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import RentalAssistant from '@/components/rental/RentalAssistant'
import { useRentalAssistant } from '@/hooks/useRentalAssistant'

function Harness() {
  const assistant = useRentalAssistant()
  return (
    <RentalAssistant
      assistant={assistant}
      expanded
      basic={false}
      error=""
      onFocus={vi.fn()}
      onDetail={vi.fn()}
      onSave={vi.fn()}
      isSaved={() => false}
    />
  )
}

afterEach(() => vi.unstubAllGlobals())

it('keeps the selected target through refinement and uses search for pagination and filter changes', async () => {
  const criteria = {
    kind: 'ROOM',
    maxRent: 4000000,
    below: true,
    destination: 'Bách Khoa',
    amenities: [],
    priorities: [],
    preferred: [],
    required: [],
  }
  const target = { lat: 21.005, lon: 105.842 }
  const choices = [
    { placeId: 'a', displayName: 'Bách Khoa Hà Nội', lat: target.lat, lng: target.lon },
  ]
  const matches = Array.from({ length: 4 }, (_, index) => ({
    rank: index + 1,
    score: 94 - index,
    reasons: ['Có ban công'],
    limitations: [],
    alerts: [],
    floodCount: 0,
    listing: {
      id: index + 1,
      title: 'Nhà #' + String(index + 1),
      area: 24,
      kind: 'ROOM',
      rent: 3200000,
      demo: true,
    },
  }))
  const first = {
    criteria,
    target,
    choices: [],
    answer: 'Có 4 tin',
    matches: matches.slice(0, 3),
    total: 4,
  }
  const replies = [
    { ...first, choices, answer: 'Chọn điểm đến', matches: [], total: 0, target: null },
    first,
    { ...first, matches: matches.slice(3) },
    { ...first, criteria: { ...criteria, maxRent: null } },
    first,
  ]
  const fetchMock = vi.fn<(url: string, options: RequestInit) => Promise<Response>>(() =>
    Promise.resolve(Response.json(replies.shift())),
  )
  vi.stubGlobal('fetch', fetchMock)
  render(<Harness />)
  expect(screen.getByText('AI chạy trên máy · Không phí API')).toBeInTheDocument()
  const send = (value: string) => {
    fireEvent.change(screen.getByLabelText('Nhu cầu tìm nhà'), { target: { value } })
    fireEvent.click(screen.getByLabelText('Gửi yêu cầu'))
  }
  send('Phòng trọ dưới 4 triệu gần Bách Khoa')
  fireEvent.click(await screen.findByText('Bách Khoa Hà Nội'))
  expect(await screen.findAllByText('Tin mô phỏng')).toHaveLength(3)
  fireEvent.click(screen.getByText(/Xem thêm/))
  expect(await screen.findByText('Nhà #4')).toBeInTheDocument()
  fireEvent.click(screen.getByLabelText('Bỏ Dưới 4 triệu'))
  await waitFor(() => expect(screen.queryByLabelText('Bỏ Dưới 4 triệu')).toBeNull())
  send('Ưu tiên giá rẻ')
  await screen.findByLabelText('Bỏ Dưới 4 triệu')
  expect(fetchMock.mock.calls.map(([url]) => url.split('/').pop())).toEqual([
    'chat',
    'search',
    'search',
    'search',
    'chat',
  ])
  const last = fetchMock.mock.calls.at(-1)?.[1].body
  if (typeof last !== 'string') throw new Error('Missing request body')
  expect(JSON.parse(last)).toMatchObject({
    target,
    previous: { maxRent: null, kind: 'ROOM' },
  })
  expect(last).not.toContain('Nhà #')
  fireEvent.click(screen.getByText('Trò chuyện mới'))
  expect(screen.queryAllByRole('article')).toHaveLength(0)
})
