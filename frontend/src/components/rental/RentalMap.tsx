import { rentalLabels as t } from '@/lib/rentalLabels'
import { useEffect, useMemo, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import RentalMarkers from './RentalMarkers'
import MapView from '../map/MapView'
import SearchBar from '../common/SearchBar'
import SheetHandle from '../common/SheetHandle'
import HomeIcon from '../report/HomeIcon'
import { isInsideHanoi, type LatLng } from '@/lib/geo'
import { kinds, message, rentalApi, RentalError, type Publisher, type Rental, type RentalPoint } from '@/api/rentals'
import AccountForm from './AccountForm'
import RentalForm from './RentalForm'
import { RentalCard, RentalDetail } from './RentalCard'
import RentalAssistant from './RentalAssistant'
import type { Assistant } from '@/hooks/useRentalAssistant'

interface Props {
  assistant: Assistant
  initial: LatLng | null
  onClose: () => void
  onReport: (item: Rental) => void
  isSaved: (item: Rental) => boolean
  onSave: (item: Rental) => boolean
}

export default function RentalMap({ initial, onClose, onReport, isSaved, onSave, assistant }: Props) {
  const client = useQueryClient()
  const [mine, setMine] = useState(false)
  const [expanded, setExpanded] = useState(true)
  const [posting, setPosting] = useState(false)
  const [editor, setEditor] = useState<{ listing?: Rental }>()
  const [selected, setSelected] = useState<number>()
  const { focused, setFocused } = assistant
  const [aiItem, setAiItem] = useState<Rental>()
  const status = useQuery({
    queryKey: ['assistant-status'], queryFn: () => rentalApi<{ enabled:boolean; basic:boolean }>('/assistant/status'),
    retry: false, staleTime: 60000,
  })
  const ai = assistant.active && !mine && status.data?.enabled === true
  const [point, setPoint] = useState(initial)
  const [picking, setPicking] = useState(false)
  const [pin, setPin] = useState(initial)
  const [page, setPage] = useState(0)
  const [kind, setKind] = useState('')
  const [q, setQ] = useState('')
  const [search, setSearch] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const account = useQuery({
    queryKey: ['rental-account'], queryFn: () => rentalApi<Publisher | null>('/account'),
    staleTime: 0, gcTime: 0, retry: false, refetchOnWindowFocus: true,
  })
  const user = account.data
  const filters = new URLSearchParams({ mine: String(mine), kind, q })
  const key = ['rentals', mine ? user?.id : 'public', q, kind]
  const refresh = {
    enabled: !ai && (!mine || !!user), retry: false, staleTime: 0, gcTime: 0, refetchOnWindowFocus: !editor,
    refetchInterval: editor ? false as const : 60000,
  }
  const query = useQuery({
    ...refresh, queryKey: [...key, page],
    queryFn: () => rentalApi<Rental[]>(`?${filters.toString()}&page=${page}`),
  })
  const pins = useQuery({
    ...refresh, queryKey: [...key, 'map'],
    queryFn: () => rentalApi<RentalPoint[]>(`/map?${filters.toString()}`),
  })
  const items = useMemo(() => query.data?.slice(0, 30) ?? [], [query.data])
  const ranked = useMemo(() => assistant.result?.matches.map(m => m.listing) ?? [], [assistant.result])
  const points = ai ? ranked : pins.data ?? items
  const current = ai ? aiItem : items.find(item => item.id === selected)
  const highlighted = ai && ranked.find(item => item.id === focused)
  const form = editor && !!user
  const title = form ? (editor.listing ? t.editTitle : t.post)
    : current ? t.details : mine ? t.mine : ai ? 'An Cư AI' : t.browse
  const subtitle = mine ? user?.displayName ?? t.publishers
    : ai && current ? (current.demo ? 'Tin mô phỏng' : 'Người dùng đăng')
    : ai ? 'Trợ lý tìm nhà tại Hà Nội'
    : current || !pins.data ? t.disclaimer : t.count(points.length)

  function reset(own: boolean, useAI = false) {
    assistant.setActive(useAI)
    setAiItem(undefined)
    setFocused(undefined)
    setMine(own)
    setPosting(false)
    setEditor(undefined)
    setSelected(undefined)
    setExpanded(true)
    setError('')
    setNotice('')
    setPage(0)
    setQ('')
    setSearch('')
    setKind('')
  }

  async function inspect(id: number, save = false) {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      const item = await rentalApi<Rental>(`/${id}`)
      if (save) {
        if (!onSave(item)) setError(t.saveError)
      } else {
        setAiItem(item)
        setFocused(id)
        setExpanded(false)
      }
    } catch (e) {
      if (e instanceof RentalError && e.status===404) {
        assistant.removeListing(id)
        setAiItem(undefined)
        setError('Tin này đã được gỡ hoặc đã cho thuê.')
      } else setError(message(e))
    } finally {
      setBusy(false)
    }
  }

  function open(id: number, offset?: number) {
    if (offset !== undefined) setPage(Math.floor(offset / 30))
    setSelected(id)
    setExpanded(false)
    setNotice('')
    setError('')
  }

  function begin(item?: Rental) {
    setPoint(item ?? initial)
    setExpanded(true)
    setEditor({ listing: item })
    setNotice('')
    setError('')
  }

  function back() {
    setError('')
    if (picking) setPicking(false)
    else if (form) setEditor(undefined)
    else if (current) { setSelected(undefined); setAiItem(undefined); setExpanded(true) }
    else if (mine) reset(false)
    else onClose()
  }

  async function change(path: string, method: string, success: string) {
    setBusy(true)
    setError('')
    try {
      await rentalApi(path, method)
      if (path === '/account/logout') {
        client.setQueryData(['rental-account'], null)
        client.removeQueries({ queryKey: ['rentals', user?.id] })
        reset(false)
      } else {
        reset(true)
        await client.invalidateQueries({ queryKey: ['rentals'] })
      }
      setNotice(success)
    } catch (e) {
      setError(message(e))
      void account.refetch()
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => {
    if (selected !== undefined && !editor && query.isSuccess && !current) setSelected(undefined)
  }, [current, selected, editor, query.isSuccess])

  function place(pos: LatLng) {
    if (!isInsideHanoi(pos)) {
      setError(t.outside)
      return
    }
    setPin(pos)
    setError('')
  }

  return (
    <div className="map-page relative w-screen overflow-hidden" onKeyDown={event => {
      if (event.key === 'Escape' && !event.defaultPrevented && !busy) back()
    }}>
      <MapView selectedLocation={picking ? pin : current ?? null} center={picking ? pin : current ?? (highlighted || initial)}
        rentalPoints={!picking && !current && !form && !highlighted ? points : undefined}
        panelOpen={!picking} onLocationSelect={pos => { if (picking) place(pos) }}>
        {!picking && !current && !form && <RentalMarkers points={points} ranked={ai} focused={focused}
          onOpen={ai ? id => void inspect(id) : open} />}
      </MapView>
      {picking ? <>
        <div className="map-search"><SearchBar onSelect={place} /></div>
        <div className="absolute inset-x-3 bottom-8 z-30 mx-auto max-w-md space-y-3 rounded-2xl bg-white p-4 shadow-lg">
          <p className="text-sm font-semibold">{t.pickHint}</p>
          {pin && <p className="text-xs text-slate-600">{pin.lat.toFixed(5)}, {pin.lng.toFixed(5)}</p>}
          {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
          <div className="grid grid-cols-2 gap-2">
            <button className="panel-action" onClick={back}>{t.cancel}</button>
            <button className="panel-action panel-action--primary" disabled={!pin || !!error}
              onClick={() => { setPoint(pin); setPicking(false) }}>{t.usePoint}</button>
          </div>
        </div>
      </> : (
        <button onClick={onClose} className="panel-action absolute left-3 top-3 z-20 shadow-md">
          <HomeIcon name="back" />{t.map}
        </button>
      )}
      <section className={`bottom-sheet rental-panel ${picking ? '!hidden' : ''} ${expanded ? 'bottom-sheet--expanded' : 'bottom-sheet--collapsed'}`}
        role="dialog" aria-labelledby="rent-title">
        <div className="panel-heading">
          <SheetHandle expanded={expanded} onExpandedChange={setExpanded} controlsId="rental-body" />
          <div className="flex items-center gap-2 px-3 pb-3">
            {current || form ? (
              <button className="panel-close" aria-label={t.back} onClick={back}><HomeIcon name="back" /></button>
            ) : <span className="grid size-10 place-items-center rounded-xl bg-primary-50 text-primary-700"><HomeIcon name="house" className="size-5" /></span>}
            <div className="min-w-0 flex-1">
              <h2 id="rent-title" className="text-base font-bold text-slate-900">{title}</h2>
              <p className="truncate text-xs text-slate-500">
                {subtitle}
              </p>
            </div>
            <button className="panel-close" onClick={onClose} aria-label={t.close}><HomeIcon name="close" className="size-5" /></button>
          </div>
          {!current && !form && <div className="mx-3 mb-3 flex gap-1 rounded-xl bg-slate-100 p-1">
            {[t.searchTab, ...(status.data?.enabled ? ['An Cư AI'] : []), t.mine].map(tab => (
              <button key={tab} aria-pressed={tab === (mine ? t.mine : ai ? 'An Cư AI' : t.searchTab)}
                disabled={busy} onClick={() => reset(tab===t.mine, tab==='An Cư AI')}
                className="flex min-h-10 flex-1 items-center justify-center gap-1 rounded-lg text-[13px] font-semibold text-slate-600 aria-pressed:bg-white aria-pressed:text-primary-700 aria-pressed:shadow-sm">
                {tab==='An Cư AI' && <HomeIcon name="sparkle" className="size-4 text-primary-600" />}{tab}
              </button>
            ))}
          </div>}
        </div>
        {ai && !current ? (
          <RentalAssistant assistant={assistant} basic={assistant.result?.basic ?? !!status.data?.basic} focused={focused} error={error} expanded={expanded}
            onFocus={item => { setFocused(item.id); setExpanded(false) }} onDetail={id => void inspect(id)}
            isSaved={isSaved} onSave={item => void inspect(item.id,true)} />
        ) : form ? (
          <RentalForm listing={editor.listing} point={point} onPick={() => { setPin(point); setPicking(true); setError('') }}
            onCancel={back} onSaved={() => {
              reset(true)
              setNotice(editor.listing ? t.updated : t.published)
              void client.invalidateQueries({ queryKey: ['rentals'] })
            }} />
        ) : (
          <div id="rental-body" key={`${mine ? 'own' : 'public'}-${selected ?? page}`} className="panel-body p-3 text-sm">
            {error && <p role="alert" className="text-rose-700">{error}</p>}
            {notice && <p role="status" className="rounded-xl bg-emerald-50 p-3 text-emerald-800">{notice}</p>}
            {mine && !user ? account.isPending ? <p>{t.loading}</p> : account.isError ?
              <button className="panel-action" onClick={() => { void account.refetch() }}>{t.refresh}</button> :
              <AccountForm onLogin={publisher => {
                client.setQueryData(['rental-account'], publisher)
                if (posting) begin()
              }} /> : current ? (
              <RentalDetail item={current} mine={mine} saved={isSaved(current)} busy={busy}
                onEdit={() => begin(current)} onReport={() => onReport(current)}
                onSave={() => { if (ai) void inspect(current.id,true); else if (!onSave(current)) setError(t.saveError) }}
                onToggle={() => { void change(`/${current.id}/availability?available=${String(!current.available)}`,
                  'PUT', current.available ? t.hidden : t.relisted) }}
                onDelete={() => { void change(`/${current.id}`, 'DELETE', t.deleted) }} />
            ) : <>
              {mine ? (
                <div className="flex items-center justify-between gap-2 px-1">
                  <span className="truncate text-slate-600">@{user?.username}</span>
                  <button disabled={busy} className="min-h-9 shrink-0 font-semibold text-primary-700"
                    onClick={() => { void change('/account/logout', 'POST', t.loggedOut) }}>{t.logout}</button>
                </div>
              ) : (
                <form className="space-y-2" onSubmit={e => { e.preventDefault(); setPage(0); setQ(search.trim()) }}>
                  <div className="flex gap-2">
                    <input type="search" maxLength={120} aria-label={t.search} value={search} onChange={e => {
                      setSearch(e.target.value)
                      if (!e.target.value) { setPage(0); setQ('') }
                    }} placeholder={t.searchHint} className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 text-base" />
                    <button className="panel-action text-primary-700">{t.find}</button>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {Object.entries({ '': t.all, ...kinds }).map(([key, label]) => (
                      <button type="button" key={key} aria-pressed={kind === key} onClick={() => { setPage(0); setKind(key) }}
                        className="rounded-full border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium aria-pressed:border-primary-200 aria-pressed:bg-primary-50 aria-pressed:text-primary-700">{label}</button>
                    ))}
                  </div>
                </form>
              )}
              {query.isPending ? <p>{t.searching}</p> : query.isError ? (
                <button className="panel-action" onClick={() => { void query.refetch() }}>{t.retry}</button>
              ) : items.length ? items.map(item => <RentalCard key={item.id} item={item} onOpen={() => open(item.id)} />) : (
                <div className="px-2 py-6 text-center">
                  <HomeIcon name="house" className="mx-auto mb-3 size-10 text-primary-500" />
                  <p className="font-semibold text-slate-800">{mine ? t.emptyOwn : t.emptyPublic}</p>
                  <p className="mt-1 text-xs text-slate-500">{mine ? t.ownHint : t.emptyHint}</p>
                </div>
              )}
              {(page > 0 || (query.data?.length ?? 0) > 30) && <div className="flex items-center justify-between gap-2">
                <button className="panel-action" disabled={!page} onClick={() => setPage(page - 1)}>{t.previous}</button>
                <span>{page + 1}</span>
                <button className="panel-action" disabled={(query.data?.length ?? 0) <= 30} onClick={() => setPage(page + 1)}>{t.next}</button>
              </div>}
            </>}
          </div>
        )}
        {!ai && !form && !current && (!mine || user) && (
          <div className="panel-actions grid-cols-1">
            <button className="panel-action panel-action--primary text-sm" onClick={() => {
              reset(true)
              if (user) begin()
              else setPosting(true)
            }}><HomeIcon name="plus" />{t.post}</button>
          </div>
        )}
      </section>
    </div>
  )
}
