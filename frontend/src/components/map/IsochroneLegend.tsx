import { vi } from '@/lib/i18n'

const ISOCHRONE_COLORS = { 15: '#047857', 30: '#2563eb' }

export default function IsochroneLegend() {
  return (
    <div className="mt-2 flex flex-wrap gap-2">
      {Object.entries(ISOCHRONE_COLORS).map(([minutes, value]) => (
        <span
          key={minutes}
          className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700"
        >
          <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: value }} />
          {vi.isochrone.minutes(Number(minutes))}
        </span>
      ))}
    </div>
  )
}
