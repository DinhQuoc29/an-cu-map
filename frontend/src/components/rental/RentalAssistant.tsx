import { useEffect, useRef } from 'react'
import { kinds, price, type Rental } from '@/api/rentals'
import type { Assistant, Match } from '@/hooks/useRentalAssistant'
import { vi } from '@/lib/i18n'
import HomeIcon from '../report/HomeIcon'
import AssistantFilters from './AssistantFilters'

const examples = [
  ['price', 'Phòng trọ dưới 4 triệu gần Đại học Bách Khoa'],
  ['amenities', 'Căn hộ gần siêu thị và bệnh viện'],
  ['route', 'Đi làm tại Cầu Giấy dưới 20 phút bằng xe máy'],
  ['house', 'Phòng có ban công, diện tích trên 25 m²'],
] as const

interface Props {
  assistant: Assistant
  basic: boolean
  focused?: number
  onFocus: (item: Rental) => void
  onDetail: (id: number) => void
  onSave: (item: Rental) => void
  isSaved: (item: Rental) => boolean
  error: string
  expanded: boolean
}

function Recommendation({
  match,
  focused,
  onFocus,
  onDetail,
  onSave,
  isSaved,
}: Pick<Props, 'focused' | 'onFocus' | 'onDetail' | 'onSave' | 'isSaved'> & { match: Match }) {
  const { listing: item, rank, score, reasons, limitations, floodCount, alerts } = match
  const saved = isSaved(item)
  return (
    <article
      id={`ai-house-${item.id}`}
      className={`space-y-2.5 rounded-2xl border bg-white p-3.5 shadow-sm ${focused === item.id ? 'border-primary-500 ring-2 ring-primary-100' : 'border-slate-200'}`}
    >
      <div className="flex items-center gap-2 text-xs">
        <span className="grid size-6 place-items-center rounded-lg bg-primary-600 font-bold text-white">
          {rank}
        </span>
        <span className="font-semibold text-emerald-700">{score}/100 điểm phù hợp</span>
        <span className="ml-auto text-slate-500">
          {item.demo ? 'Tin mô phỏng' : 'Người dùng đăng'}
        </span>
      </div>
      <button className="block w-full space-y-1 text-left" onClick={() => onDetail(item.id)}>
        <span className="block font-bold text-slate-900 [overflow-wrap:anywhere]">
          {item.title}
        </span>
        <span className="block text-xs text-slate-500">
          {kinds[item.kind]} · {item.area} m² · {item.address}
        </span>
        <span className="block font-bold text-primary-700">{price(item.rent)}</span>
      </button>
      <div className="space-y-1.5 rounded-xl bg-slate-50 p-2.5 text-xs leading-relaxed text-slate-700">
        <p>{reasons.join(' · ')}</p>
        {limitations.length > 0 && <p className="text-amber-800">{limitations.join(' · ')}</p>}
        {floodCount !== null && (
          <div className="flex items-start gap-1.5 text-slate-600">
            <HomeIcon name="flood" className="mt-0.5 size-4 shrink-0" />
            <span>
              {floodCount
                ? vi.flood.evidenceCount(floodCount, 500)
                : 'Chưa có ghi nhận ngập đã duyệt trong 500 m'}
            </span>
          </div>
        )}
        {alerts.map((a) => (
          <p key={a.type} className="font-semibold text-amber-800">
            {vi.floodModel.alertTitles[a.type]}
          </p>
        ))}
      </div>
      <div className="grid grid-cols-3 gap-1.5">
        <button className="panel-action px-1" onClick={() => onFocus(item)}>
          <HomeIcon name="pin" />
          Bản đồ
        </button>
        <button className="panel-action px-1" onClick={() => onDetail(item.id)}>
          Chi tiết
        </button>
        <button
          className="panel-action panel-action--primary px-1"
          disabled={saved}
          onClick={() => onSave(item)}
        >
          <HomeIcon name={saved ? 'check' : 'bookmark'} />
          {saved ? 'Đã lưu' : 'Lưu nhà'}
        </button>
      </div>
    </article>
  )
}

export default function RentalAssistant(props: Props) {
  const { assistant: a, basic, expanded, error } = props
  const { result, history, failure, pending, draft, setDraft, run } = a
  const body = useRef<HTMLDivElement>(null)
  const turn = useRef<HTMLDivElement>(null)
  const previousCount = useRef(0)
  const busy = !!pending
  const hasMore = result && result.total > result.matches.length
  const latest = history.length - 1

  useEffect(() => {
    const el = body.current
    if (!el) return
    if (failure || (pending && 'message' in pending)) el.scrollTop = el.scrollHeight
    else if (pending && 'offset' in pending && pending.offset)
      previousCount.current = pending.offset
    else if (turn.current && !pending) {
      const next = previousCount.current
        ? el.querySelectorAll('article')[previousCount.current]
        : null
      previousCount.current = 0
      el.scrollTop +=
        (next ?? turn.current).getBoundingClientRect().top - el.getBoundingClientRect().top - 10
    }
  }, [history, failure, pending])

  useEffect(() => {
    if (props.focused)
      document.getElementById(`ai-house-${props.focused}`)?.scrollIntoView({ block: 'start' })
  }, [props.focused])

  return (
    <>
      <div id="rental-body" className="panel-body space-y-3 p-3 text-sm" ref={body}>
        {!history.length && !busy && (
          <section className="space-y-3">
            <div className="rounded-2xl border border-primary-100 bg-gradient-to-br from-primary-50 via-white to-sky-50 p-4">
              <div className="mb-3 grid size-10 place-items-center rounded-xl bg-primary-600 text-white shadow-sm">
                <HomeIcon name="sparkle" className="size-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">Bạn muốn ở đâu tại Hà Nội?</h3>
              <p className="mt-1 text-sm leading-relaxed text-slate-600">
                Cho mình biết ngân sách, nơi làm việc hoặc điều bạn thích ở căn nhà mới.
              </p>
            </div>
            <p className="px-1 text-xs font-semibold text-slate-500">Thử một gợi ý</p>
            <div className="space-y-2">
              {examples.map(([icon, text]) => (
                <button
                  key={text}
                  type="button"
                  onClick={() => void run({ message: text })}
                  className="flex w-full items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 text-left text-[13px] font-medium text-slate-700 hover:border-primary-300 hover:text-primary-700"
                >
                  <HomeIcon name={icon} className="size-5 shrink-0 text-primary-600" />
                  {text}
                </button>
              ))}
            </div>
          </section>
        )}
        {history.map((entry, i) => (
          <div key={i} ref={i === latest ? turn : undefined} className="space-y-2">
            <p className="ml-auto w-fit max-w-[88%] rounded-2xl rounded-br-sm bg-primary-600 px-3.5 py-2.5 text-white [overflow-wrap:anywhere]">
              {entry.user}
            </p>
            <div className="flex gap-2 px-1 leading-relaxed text-slate-700">
              <HomeIcon name="sparkle" className="mt-0.5 size-5 shrink-0 text-primary-600" />
              <p>{i === latest && result ? result.answer : entry.answer}</p>
            </div>
          </div>
        ))}
        {result && (
          <>
            <AssistantFilters assistant={a} />
            {result.choices.map((place) => (
              <button
                key={place.placeId}
                disabled={busy}
                className="panel-action w-full justify-start text-left"
                onClick={() =>
                  void run({
                    criteria: result.criteria,
                    target: { lat: place.lat, lon: place.lng },
                    offset: 0,
                    label: place.displayName,
                  })
                }
              >
                <HomeIcon name="pin" className="size-4 shrink-0 text-primary-600" />
                {place.displayName}
              </button>
            ))}
            {result.matches.length > 0 && (
              <p className="text-[11px] leading-relaxed text-slate-500">
                Điểm tương đối giữa các tin phù hợp · Tiện ích và khoảng cách theo OpenStreetMap.
                {result.criteria.mode && ' Valhalla · ' + vi.commute.disclaimer} Thiếu ghi nhận
                không đồng nghĩa với không ngập.
              </p>
            )}
            {result.matches.map((m) => (
              <Recommendation key={m.listing.id} match={m} {...props} />
            ))}
            {hasMore && (
              <button
                className="panel-action w-full text-primary-700"
                disabled={busy}
                onClick={() =>
                  void run({
                    criteria: result.criteria,
                    target: result.target,
                    offset: result.matches.length,
                  })
                }
              >
                Xem thêm ({result.matches.length}/{result.total})
              </button>
            )}
            {result.partial && (
              <button
                className="panel-action w-full"
                disabled={busy}
                onClick={() =>
                  void run({
                    criteria: result.criteria,
                    target: result.target,
                    offset: 0,
                    label: 'Thử tính lại đường đi',
                  })
                }
              >
                Thử tính lại đường đi
              </button>
            )}
          </>
        )}
        {pending && (
          <div role="status" className="space-y-2">
            {'message' in pending && (
              <p className="ml-auto w-fit rounded-xl bg-primary-600 px-3 py-2 text-white [overflow-wrap:anywhere]">
                {pending.message}
              </p>
            )}
            <p className="flex items-center gap-2 text-sm text-primary-700">
              <HomeIcon name="sparkle" className="size-5 motion-safe:animate-pulse" />
              Đang tìm nhà phù hợp…
            </p>
          </div>
        )}
        {failure && (
          <div role="alert" className="rounded-xl bg-rose-50 p-3 text-rose-800">
            {failure.error}
            <button
              className="ml-2 font-semibold underline"
              onClick={() => void run(failure.action)}
            >
              Thử lại
            </button>
          </div>
        )}
      </div>
      <form
        className="shrink-0 space-y-2 border-t border-slate-200 bg-white px-3 py-3 [padding-bottom:max(12px,env(safe-area-inset-bottom))]"
        onSubmit={(e) => {
          e.preventDefault()
          if (draft.trim()) void run({ message: draft.trim() })
        }}
      >
        {error && (
          <p className="text-xs text-rose-700" role="alert">
            {error}
          </p>
        )}
        <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-1.5 focus-within:border-primary-500">
          <input
            aria-label="Nhu cầu tìm nhà"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            disabled={busy}
            maxLength={1000}
            placeholder={result ? 'Điều chỉnh yêu cầu…' : 'Nhập nhu cầu tìm nhà…'}
            className="min-w-0 flex-1 bg-transparent pl-2 text-base outline-none"
          />
          <button
            aria-label="Gửi yêu cầu"
            disabled={busy || !draft.trim()}
            className="grid size-10 place-items-center rounded-xl bg-primary-600 text-white disabled:bg-slate-200 disabled:text-slate-500"
          >
            <HomeIcon name="send" className="size-5" />
          </button>
        </div>
        <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
          <span>
            {basic
              ? 'Tìm cơ bản · AI cục bộ chưa sẵn sàng'
              : expanded
                ? 'AI chạy trên máy · Không phí API'
                : 'AI cục bộ · Không phí API'}
          </span>
          <button
            type="button"
            className="shrink-0 font-semibold text-primary-700"
            onClick={a.clear}
          >
            Trò chuyện mới
          </button>
        </div>
      </form>
    </>
  )
}
