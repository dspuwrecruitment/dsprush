import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { ANON_APPLICATION_COLUMNS, saveReviews, type RcMember } from '../lib/rcTest'

// RC member experience. Test tables only. Applications are fetched WITHOUT
// name/email columns, so reviewers only ever see the anonymous code.

interface AnonApplication {
  id: string
  code: string
  year_in_school: string | null
  grad_date: string | null
  major: string | null
  gpa: string | null
  rushed_prior: string | null
  involvements: string | null
  q_communities: string | null
  q_goal: string | null
  q_why: string | null
}

interface MyReview {
  rating: number | null
  note: string
}

type Filter = 'all' | 'todo' | 'notes'

export function RcApp({ onExit }: { onExit: () => void }) {
  const [members, setMembers] = useState<RcMember[] | null>(null)
  const [error, setError] = useState('')
  const [member, setMember] = useState<RcMember | null>(null)

  useEffect(() => {
    supabase
      .from('rctest_members')
      .select('id, name')
      .order('name')
      .then(({ data, error: e }) => {
        if (e) setError('RC test tables are not set up yet. Ask the SVP to run migration 0005.')
        setMembers(data ?? [])
      })
  }, [])

  if (!member) {
    return (
      <Shell title="RC Review" subtitle="Test · pick your name" onExit={onExit}>
        {members === null && <p className="text-center text-zinc-400 py-8">Loading…</p>}
        {error && <p className="text-sm text-red-600 text-center">{error}</p>}
        {members?.length === 0 && !error && (
          <p className="text-center text-zinc-400 py-8">No RC members yet. The SVP adds them in the Test SVP View.</p>
        )}
        <div className="flex flex-col gap-3">
          {members?.map((m) => (
            <button
              key={m.id}
              onClick={() => setMember(m)}
              className="bg-white rounded-xl border border-zinc-200 px-5 py-4 text-left hover:bg-zinc-50 active:bg-zinc-100"
            >
              <p className="text-base font-semibold text-zinc-900">{m.name}</p>
            </button>
          ))}
        </div>
      </Shell>
    )
  }

  return <Reviewer member={member} onSwitch={() => setMember(null)} onHome={onExit} />
}

function Shell({
  title,
  subtitle,
  onExit,
  children,
}: {
  title: string
  subtitle: string
  onExit: () => void
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-zinc-900 px-6 py-10 safe-top safe-bottom">
      <div className="w-full max-w-sm flex flex-col gap-6">
        <div className="text-center">
          <p className="text-xs font-semibold tracking-widest text-zinc-500 uppercase mb-1">Delta Sigma Pi</p>
          <h1 className="text-2xl font-bold text-white">{title}</h1>
          <p className="text-sm text-zinc-400 mt-1">{subtitle}</p>
        </div>
        {children}
        <button onClick={onExit} className="text-center text-sm text-zinc-500 hover:text-zinc-300">
          Back
        </button>
      </div>
    </div>
  )
}

function Reviewer({ member, onSwitch, onHome }: { member: RcMember; onSwitch: () => void; onHome: () => void }) {
  const [apps, setApps] = useState<AnonApplication[]>([])
  const [reviews, setReviews] = useState<Map<string, MyReview>>(new Map())
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<Filter>('all')
  const [openId, setOpenId] = useState<string | null>(null)

  const load = useCallback(async () => {
    const { data: assigned } = await supabase.from('rctest_assignments').select('application_id').eq('member_id', member.id)
    const ids = (assigned ?? []).map((a) => a.application_id)
    const [{ data: appRows }, { data: reviewRows }] = await Promise.all([
      ids.length
        ? supabase.from('rctest_applications').select(ANON_APPLICATION_COLUMNS).in('id', ids).order('code')
        : Promise.resolve({ data: [] as AnonApplication[] }),
      supabase.from('rctest_reviews').select('application_id, rating, note').eq('member_id', member.id),
    ])
    setApps((appRows ?? []) as unknown as AnonApplication[])
    setReviews(new Map((reviewRows ?? []).map((r) => [r.application_id, { rating: r.rating, note: r.note }])))
    setLoading(false)
  }, [member.id])

  useEffect(() => {
    load()
  }, [load])

  const done = apps.filter((a) => reviews.get(a.id)?.rating != null).length
  const open = apps.find((a) => a.id === openId) ?? null

  if (open) {
    const idx = apps.findIndex((a) => a.id === open.id)
    const nextTodo = [...apps.slice(idx + 1), ...apps.slice(0, idx)].find((a) => reviews.get(a.id)?.rating == null)
    return (
      <ReviewScreen
        key={open.id}
        app={open}
        position={`${idx + 1} of ${apps.length}`}
        initial={reviews.get(open.id) ?? { rating: null, note: '' }}
        onBack={() => setOpenId(null)}
        onHome={onHome}
        onSave={async (r, goNext) => {
          await saveReviews([{ member_id: member.id, application_id: open.id, rating: r.rating, note: r.note }])
          setReviews((prev) => new Map(prev).set(open.id, r))
          setOpenId(goNext ? (nextTodo?.id ?? null) : null)
        }}
      />
    )
  }

  const shown = apps.filter((a) => {
    const r = reviews.get(a.id)
    if (filter === 'todo') return r?.rating == null
    if (filter === 'notes') return !!r?.note
    return true
  })

  return (
    <div className="min-h-screen bg-zinc-50">
      <div className="page-container pt-4 pb-10">
        <div className="pt-[env(safe-area-inset-top)] flex items-start justify-between">
          <div>
            <h1 className="text-xl font-bold text-zinc-900">{member.name}</h1>
            <p className="text-xs text-zinc-500">
              {done} of {apps.length} reviewed
            </p>
          </div>
          <div className="flex gap-4">
            <button onClick={onSwitch} className="text-xs font-medium text-indigo-600">
              Switch name
            </button>
            <button onClick={onHome} className="text-xs font-medium text-zinc-500">
              Home
            </button>
          </div>
        </div>
        <div className="h-1.5 rounded-full bg-zinc-200 mt-3 mb-4 overflow-hidden">
          <div className="h-full bg-indigo-600" style={{ width: apps.length ? `${(done / apps.length) * 100}%` : '0%' }} />
        </div>
        <div className="flex gap-2 mb-4">
          {(['all', 'todo', 'notes'] as Filter[]).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`rounded-full px-3 py-1 text-xs font-medium border ${
                filter === f ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-zinc-600 border-zinc-300'
              }`}
            >
              {f === 'all' ? 'All' : f === 'todo' ? 'To do' : 'With notes'}
            </button>
          ))}
        </div>

        {loading && <p className="text-center text-zinc-400 py-12">Loading…</p>}
        {!loading && apps.length === 0 && (
          <p className="text-center text-zinc-400 py-12">Nothing assigned to you yet.</p>
        )}
        <div className="grid gap-3 md:grid-cols-2">
          {shown.map((a) => {
            const r = reviews.get(a.id)
            return (
              <button
                key={a.id}
                onClick={() => setOpenId(a.id)}
                className="flex items-center gap-3 rounded-lg bg-white border border-zinc-200 px-4 py-3 text-left active:bg-zinc-50"
              >
                <div className="flex-1">
                  <p className="text-sm font-semibold text-zinc-900">Applicant {a.code}</p>
                  <p className="text-xs text-zinc-500">{[a.year_in_school, a.major].filter(Boolean).join(' · ')}</p>
                </div>
                {r?.note && <span title="Has a note" className="text-amber-500 text-sm">📝</span>}
                {r?.rating != null ? (
                  <span className="w-8 h-8 rounded-full bg-emerald-600 text-white text-sm font-bold flex items-center justify-center">{r.rating}</span>
                ) : (
                  <span className="text-xs text-zinc-400">To do</span>
                )}
              </button>
            )
          })}
        </div>
        {!loading && apps.length > 0 && shown.length === 0 && (
          <p className="text-center text-zinc-400 py-8 text-sm">Nothing matches this filter.</p>
        )}
      </div>
    </div>
  )
}

function ReviewScreen({
  app,
  position,
  initial,
  onBack,
  onHome,
  onSave,
}: {
  app: AnonApplication
  position: string
  initial: MyReview
  onBack: () => void
  onHome: () => void
  onSave: (r: MyReview, goNext: boolean) => Promise<void>
}) {
  const [rating, setRating] = useState<number | null>(initial.rating)
  const [note, setNote] = useState(initial.note)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function save(goNext: boolean) {
    setSaving(true)
    setError('')
    try {
      await onSave({ rating, note: note.trim() }, goNext)
    } catch {
      setError('Could not save. Try again.')
      setSaving(false)
    }
  }

  const fields: [string, string | null][] = [
    ['Year in school', app.year_in_school],
    ['When do you intend to graduate?', app.grad_date],
    ['Relevant major', app.major],
    ['GPA', app.gpa],
    ['Rushed prior?', app.rushed_prior],
    ['What are your involvements on and off campus? Briefly describe your role in each involvement.', app.involvements],
    ['How might your potential contributions to DSP be informed by the communities/groups that have served you?', app.q_communities],
    ['Describe a personal or professional goal you have. Why are you pursuing it? What progress have you made so far?', app.q_goal],
    ['Why do you want to join DSP?', app.q_why],
  ]

  return (
    <div className="min-h-screen bg-zinc-50">
      <div className="max-w-2xl mx-auto px-4 pt-4 pb-10">
        <div className="pt-[env(safe-area-inset-top)] flex items-center justify-between mb-4">
          <button onClick={onBack} className="text-sm font-medium text-indigo-600">
            ‹ My list
          </button>
          <p className="text-xs text-zinc-500">
            Applicant {app.code} · {position}
          </p>
          <button onClick={onHome} className="text-sm font-medium text-zinc-500">
            Home
          </button>
        </div>

        <div className="flex flex-col gap-4">
          {fields.map(([q, a]) => (
            <div key={q} className="rounded-lg bg-white border border-zinc-200 p-4">
              <p className="text-xs font-medium text-zinc-500 mb-1.5">{q}</p>
              <p className="text-sm text-zinc-900 whitespace-pre-wrap">{a || '—'}</p>
            </div>
          ))}
        </div>

        <div className="rounded-lg bg-white border border-zinc-200 p-4 mt-4 flex flex-col gap-4">
          <div>
            <p className="text-sm font-semibold text-zinc-900 mb-2">Your rating</p>
            <div className="grid grid-cols-5 gap-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  onClick={() => setRating(n)}
                  className={`h-12 rounded-lg border text-lg font-bold ${
                    rating === n ? 'bg-indigo-600 border-indigo-600 text-white' : 'bg-white border-zinc-300 text-zinc-700'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
            <p className="text-xs text-zinc-400 mt-1.5">1 = weak · 5 = strong</p>
          </div>
          <div>
            <p className="text-sm font-semibold text-zinc-900 mb-2">
              Note to self <span className="font-normal text-zinc-400">(optional, only you see this)</span>
            </p>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={3}
              placeholder="Anything to revisit later…"
              className="w-full rounded-lg border border-zinc-300 p-2.5 text-sm outline-none focus:ring-2 focus:ring-indigo-600"
            />
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <div className="flex gap-2">
            <button
              disabled={saving || (rating == null && !note.trim())}
              onClick={() => save(false)}
              className="flex-1 rounded-lg border border-zinc-300 py-2.5 text-sm font-medium text-zinc-700 disabled:opacity-50"
            >
              Save
            </button>
            <button
              disabled={saving || (rating == null && !note.trim())}
              onClick={() => save(true)}
              className="flex-1 rounded-lg bg-indigo-600 py-2.5 text-sm font-medium text-white disabled:opacity-50"
            >
              Save & next
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
