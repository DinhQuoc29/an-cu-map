import { vi } from '@/lib/i18n'

const ISOCHRONE_COLORS = { 15: '#047857', 30: '#2563eb' }

export default function IsochroneLegend() {
  return (
    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
      {Object.entries(ISOCHRONE_COLORS).map(([minutes, value]) => (
        <span key={minutes} className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: value }} />
          {vi.isochrone.minutes(Number(minutes))}
        </span>
      ))}
    </div>
  )
}
