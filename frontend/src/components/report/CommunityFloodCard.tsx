import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { confirmCommunityFlood, submitCommunityFlood } from '@/api/communityFlood'
import { useCommunityFlood } from '@/hooks/useCommunityFlood'
import type { FloodSeverity } from '@/api/types'
import { isInsideHanoi, type LatLng } from '@/lib/geo'
import { vi } from '@/lib/i18n'

const labels = vi.communityFlood
const levels: FloodSeverity[] = [1, 2, 3, 4, 5]
const timeFormat = new Intl.DateTimeFormat('vi-VN', {
  day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Ho_Chi_Minh',
})

export default function CommunityFloodCard({ location }: { location: LatLng }) {
  const [showForm, setShowForm] = useState(false)
  const [severity, setSeverity] = useState<FloodSeverity>(2)
  const [depth, setDepth] = useState('')
  const queryClient = useQueryClient()
  const enabled = isInsideHanoi(location)
  const query = useCommunityFlood(location)
  const refreshReports = () => queryClient.invalidateQueries({ queryKey: ['community-flood'] })
  const create = useMutation({
    mutationFn: submitCommunityFlood,
    onSuccess: () => { setShowForm(false); setDepth(''); setSeverity(2); return refreshReports() },
  })
  const confirm = useMutation({ mutationFn: confirmCommunityFlood, onSettled: refreshReports })

  if (!enabled) return null

  return (
    <section className="report-card" aria-label={labels.title}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-gray-800">{labels.title}</h3>
        <button type="button" className="rounded-lg bg-primary-50 px-3 py-2 text-sm font-medium text-primary-700"
          aria-expanded={showForm} onClick={() => { create.reset(); setShowForm(!showForm) }}>
          {showForm ? labels.cancel : labels.add}
        </button>
      </div>
      {showForm && (
        <form className="my-3 space-y-2 rounded-lg bg-gray-50 p-3" onSubmit={event => {
          event.preventDefault()
          create.mutate({ ...location, severity, depthCm: depth ? Number(depth) : null })
        }}>
          <p className="text-xs text-gray-600">{labels.selectedPoint} {vi.report.coords(location.lat, location.lng)}</p>
          <label className="block text-sm">
            {labels.severity}
            <select value={severity} onChange={event => setSeverity(Number(event.target.value) as FloodSeverity)}
              className="ml-2 rounded border border-gray-300 p-1">
              {levels.map(level => <option key={level} value={level}>{level}/5 · {labels.severityLevels[level]}</option>)}
            </select>
          </label>
          <label className="block text-sm">
            {labels.depth}
            <input type="number" min="1" max="300" step="1" value={depth} onChange={event => setDepth(event.target.value)}
              className="ml-2 w-20 rounded border border-gray-300 p-1" />
          </label>
          <button type="submit" disabled={create.isPending} className="rounded-lg bg-primary-600 px-3 py-2 text-sm text-white disabled:opacity-50">
            {labels.submit}
          </button>
        </form>
      )}
      {create.isSuccess && <p role="status" className="mt-2 text-xs text-primary-700">{labels.sent}</p>}
      {(create.error || confirm.error) && <p role="alert" className="mt-2 text-xs text-red-700">{(create.error ?? confirm.error)?.message}</p>}
      {query.isLoading && <p role="status" className="mt-2 text-xs text-gray-500">{vi.report.loading}</p>}
      {query.isError && <button type="button" className="mt-2 text-xs text-red-700 underline" onClick={() => { void query.refetch() }}>{labels.retry}</button>}
      {query.data?.length === 0 && <p className="mt-2 text-xs text-gray-500">{labels.noReports}</p>}
      {!!query.data?.length && (
        <ul className="mt-3 max-h-64 space-y-2 overflow-y-auto" aria-label={labels.recentReports}>
          {query.data.map(report => (
            <li key={report.id} className="rounded-lg border border-gray-200 p-2 text-xs">
              <p className="font-semibold text-gray-800">
                {report.status === 'VERIFIED' ? labels.verified : labels.pending} · {labels.severity} {report.severity}/5
              </p>
              <p className="text-gray-600">{vi.report.coords(report.lat, report.lng)}</p>
              <p className="text-gray-600">{labels.observedAt} {timeFormat.format(new Date(report.createdAt))} · {labels.expiresAt} {timeFormat.format(new Date(report.expiresAt))}</p>
              {report.depthCm !== null && <p className="text-gray-600">{labels.reportedDepth} {report.depthCm} cm</p>}
              <p className="text-gray-600">{labels.confirmations(report.confirmCount)}</p>
              {report.canConfirm && <button type="button" disabled={confirm.isPending}
                onClick={() => confirm.mutate(report.id)} className="mt-1 rounded bg-primary-50 px-2 py-1 font-medium text-primary-700 disabled:opacity-50">
                {labels.confirm}
              </button>}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
