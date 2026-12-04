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
        <div className="flex items-center gap-2">
          <span aria-hidden="true" className="text-base">📢</span>
          <h3 className="text-sm font-bold text-slate-900">{labels.title}</h3>
          {!!query.data?.length && (
            <span className="rounded-full bg-cyan-100 px-2 py-0.5 text-xs font-semibold text-cyan-800">
              {query.data.length}
            </span>
          )}
        </div>
        <button
          type="button"
          className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
            showForm
              ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              : 'bg-primary-600 text-white hover:bg-primary-700'
          }`}
          aria-expanded={showForm}
          onClick={() => { create.reset(); setShowForm(!showForm) }}
        >
          {showForm ? labels.cancel : labels.add}
        </button>
      </div>

      {showForm && (
        <form
          className="mt-3 space-y-3 rounded-xl border border-primary-100 bg-primary-50/40 p-3"
          onSubmit={event => {
            event.preventDefault()
            create.mutate({ ...location, severity, depthCm: depth ? Number(depth) : null })
          }}
        >
          <p className="text-xs font-medium text-slate-600">
            {labels.selectedPoint}: <span className="font-mono text-slate-700">{vi.report.coords(location.lat, location.lng)}</span>
          </p>

          <div>
            <span className="block text-xs font-semibold text-slate-700">{labels.severity}</span>
            <div className="mt-1.5 grid grid-cols-5 gap-1">
              {levels.map(level => {
                const active = severity === level
                return (
                  <button
                    key={level}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSeverity(level)}
                    className={`rounded-lg border px-1.5 py-2 text-center text-xs transition-colors ${
                      active
                        ? 'border-primary-600 bg-primary-600 font-semibold text-white shadow-sm'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span className="block font-bold">{level}/5</span>
                    <span className="block text-[10px] leading-tight opacity-90">{labels.severityLevels[level]}</span>
                  </button>
                )
              })}
            </div>
          </div>

          <label className="block text-xs font-semibold text-slate-700">
            <span>{labels.depth}</span>
            <div className="mt-1 flex items-center gap-2">
              <input
                type="number"
                min="1"
                max="300"
                step="1"
                placeholder="VD: 30"
                value={depth}
                onChange={event => setDepth(event.target.value)}
                className="w-28 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 outline-none focus:border-primary-500"
              />
              <span className="text-xs text-slate-500">cm</span>
            </div>
          </label>

          <button
            type="submit"
            disabled={create.isPending}
            className="w-full rounded-xl bg-primary-600 px-3 py-2 text-sm font-semibold text-white transition-colors hover:bg-primary-700 disabled:opacity-50"
          >
            {labels.submit}
          </button>
        </form>
      )}

      {create.isSuccess && (
        <p role="status" className="mt-2.5 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
          {labels.sent}
        </p>
      )}
      {(create.error || confirm.error) && (
        <p role="alert" className="mt-2.5 rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
          {(create.error ?? confirm.error)?.message}
        </p>
      )}
      {query.isLoading && <p role="status" className="mt-2.5 text-xs text-slate-500">{vi.report.loading}</p>}
      {query.isError && (
        <button type="button" className="mt-2.5 text-xs font-medium text-red-700 underline" onClick={() => { void query.refetch() }}>
          {labels.retry}
        </button>
      )}
      {query.data?.length === 0 && (
        <p className="mt-2.5 rounded-xl bg-slate-50 p-2.5 text-xs text-slate-500">{labels.noReports}</p>
      )}

      {!!query.data?.length && (
        <ul className="mt-3 max-h-64 space-y-2 overflow-y-auto" aria-label={labels.recentReports}>
          {query.data.map(report => {
            const isVerified = report.status === 'VERIFIED'
            return (
              <li
                key={report.id}
                className={`rounded-xl border p-3 text-xs ${
                  isVerified ? 'border-cyan-200 bg-cyan-50/40' : 'border-slate-200 bg-slate-50/60'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <span className={`rounded-full px-2 py-0.5 font-semibold ${
                    isVerified ? 'bg-cyan-100 text-cyan-900' : 'bg-purple-100 text-purple-800'
                  }`}>
                    {isVerified ? labels.verified : labels.pending}
                  </span>
                  <span className="font-semibold text-slate-800">
                    {labels.severity}: {report.severity}/5 ({labels.severityLevels[report.severity]})
                  </span>
                </div>

                <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-slate-600">
                  <span>{labels.observedAt} {timeFormat.format(new Date(report.createdAt))}</span>
                  <span>{labels.expiresAt} {timeFormat.format(new Date(report.expiresAt))}</span>
                  {report.depthCm !== null && (
                    <span className="font-medium text-slate-800">{labels.reportedDepth}: {report.depthCm} cm</span>
                  )}
                </div>

                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-slate-600">{labels.confirmations(report.confirmCount)}</span>
                  {report.canConfirm && (
                    <button
                      type="button"
                      disabled={confirm.isPending}
                      onClick={() => confirm.mutate(report.id)}
                      className="rounded-lg bg-white px-2.5 py-1.5 font-semibold text-primary-700 ring-1 ring-primary-200 transition-colors hover:bg-primary-50 disabled:opacity-50"
                    >
                      {labels.confirm}
                    </button>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
