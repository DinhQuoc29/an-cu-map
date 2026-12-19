import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import CommuteCard from '@/components/report/CommuteCard'

describe('commute recovery', () => {
  it('allows retry when routing is unavailable', () => {
    const retry = vi.fn()
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(<QueryClientProvider client={client}>
      <CommuteCard data={null} isLoading={false} hasDest currentMode="auto"
        onDestChange={vi.fn()} onModeChange={vi.fn()} onRetry={retry} />
    </QueryClientProvider>)
    fireEvent.click(screen.getByRole('button', { name: 'Thử tính lại' }))
    expect(retry).toHaveBeenCalledOnce()
    expect(screen.getByText(/chưa tính kẹt xe/)).toBeInTheDocument()
  })

  it('switches travel mode when clicking a route result card and uses custom mode icons', () => {
    const onModeChange = vi.fn()
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const { container } = render(<QueryClientProvider client={client}>
      <CommuteCard
        data={[
          { mode: 'motor_scooter', durationS: 900, distanceM: 5400, idealOnly: true },
          { mode: 'auto', durationS: 1200, distanceM: 6100, idealOnly: true },
          { mode: 'bicycle', durationS: 1800, distanceM: 5300, idealOnly: true },
          { mode: 'pedestrian', durationS: 3600, distanceM: 5000, idealOnly: true },
        ]}
        isLoading={false}
        hasDest
        currentMode="motor_scooter"
        onDestChange={vi.fn()}
        onModeChange={onModeChange}
        onRetry={vi.fn()}
      />
    </QueryClientProvider>)

    const srcs = new Set(Array.from(container.querySelectorAll('button[aria-pressed] img')).map((img) => img.getAttribute('src')))
    expect(srcs).toEqual(new Set(['/motorbike.png', '/car.png', '/bicycle.png', '/walk.png']))

    fireEvent.click(screen.getByText('6.1 km'))
    expect(onModeChange).toHaveBeenCalledWith('auto')
  })
})
