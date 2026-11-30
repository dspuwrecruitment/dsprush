import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { ANON_APPLICATION_COLUMNS, saveReviews, type RcMember } from '../lib/rcTest'
import { ThemeProvider, ThemeToggle, useWide } from '../showcase/Theme'

// Committee member experience. Test tables only. Applications are fetched WITHOUT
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
        if (e) setError('The committee tables are not set up yet. Ask the SVP to run migration 0005.')
        setMembers(data ?? [])
      })
  }, [])

  return (
    <ThemeProvider>
      <header className="d-top">
        <div className="d-brand">
          DSP Rush
          <span className="d-lbl" style={{ border: '1px solid var(--rule)', padding: '3px 7px' }}>
            Committee review
          </span>
        </div>
        <div className="d-top-right">
          {member && (
            <span className="d-muted" style={{ fontSize: 12 }}>
              Reviewing as <b style={{ color: 'var(--fg)' }}>{member.name}</b>
              <button className="d-link" style={{ marginLeft: 10 }} onClick={() => setMember(null)}>
                Switch name
              </button>
            </span>
          )}
          <button className="d-link" onClick={onExit}>
            Home
          </button>
          <ThemeToggle />
        </div>
      </header>
      {member ? (
        <Reviewer member={member} />
      ) : (
        <div style={{ maxWidth: 520, margin: '0 auto', padding: '48px 24px' }}>
          <div className="d-lbl">Committee review</div>
          <h1 style={{ fontSize: 28, fontWeight: 600, marginTop: 8 }}>Pick your name</h1>
          <p className="d-muted" style={{ marginTop: 8 }}>You will see only the applications assigned to you.</p>
          <div style={{ marginTop: 24, borderTop: '2px solid var(--fg)' }}>
            {members === null && <p className="d-faint" style={{ padding: '16px 0' }}>Loading…</p>}
            {error && <p style={{ color: 'var(--danger)', padding: '16px 0' }}>{error}</p>}
            {members?.length === 0 && !error && <p className="d-faint" style={{ padding: '16px 0' }}>No committee members yet. The SVP adds them in the Committee tab.</p>}
            {members?.map((m) => (
              <button
                key={m.id}
                onClick={() => setMember(m)}
                style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 2px', background: 'none', border: 0, borderBottom: '1px solid var(--rule)', color: 'var(--fg)', textAlign: 'left' }}
              >
                <span style={{ fontSize: 15, fontWeight: 600 }}>{m.name}</span>
                <span className="d-faint">&rsaquo;</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </ThemeProvider>
  )
}

function Reviewer({ member }: { member: RcMember }) {
  const wide = useWide(1000)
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
  const firstTodo = apps.find((a) => reviews.get(a.id)?.rating == null) ?? apps[0] ?? null
  const activeId = openId ?? (wide ? (firstTodo?.id ?? null) : null)
  const active = apps.find((a) => a.id === activeId) ?? null
  const idx = active ? apps.findIndex((a) => a.id === active.id) : -1

  const shown = apps.filter((a) => {
    const r = reviews.get(a.id)
    if (filter === 'todo') return r?.rating == null
    if (filter === 'notes') return !!r?.note
    return true
  })

  const list = (
    <div style={{ borderRight: wide ? '1px solid var(--rule)' : 0, paddingTop: 24 }}>
      <div style={{ padding: '0 24px 14px' }}>
        <div className="d-lbl">Assigned to you</div>
        <div style={{ marginTop: 6, fontSize: 22, fontWeight: 600, letterSpacing: '-0.02em' }}>
          {done} of {apps.length} reviewed
        </div>
        <div style={{ marginTop: 10, height: 3, background: 'var(--rule2)' }}>
          <div style={{ width: apps.length ? `${(done / apps.length) * 100}%` : 0, height: 3, background: 'var(--accent)' }} />
        </div>
        <div style={{ marginTop: 14, display: 'flex', gap: 6 }}>
          {(['all', 'todo', 'notes'] as Filter[]).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className="d-lbl"
              style={{ padding: '3px 8px', border: '1px solid var(--field-border)', background: filter === f ? 'var(--accent)' : 'var(--bg)', color: filter === f ? 'var(--on-accent)' : 'var(--muted)' }}
            >
              {f === 'all' ? 'All' : f === 'todo' ? 'To do' : 'Notes'}
            </button>
          ))}
        </div>
      </div>
      {loading && <p className="d-faint" style={{ padding: '12px 24px' }}>Loading…</p>}
      {!loading && apps.length === 0 && <p className="d-faint" style={{ padding: '12px 24px' }}>Nothing assigned to you yet.</p>}
      {shown.map((a) => {
        const r = reviews.get(a.id)
        return (
          <button
            key={a.id}
            onClick={() => setOpenId(a.id)}
            style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: '10px 24px', border: 0, borderTop: '1px solid var(--rule2)', textAlign: 'left', color: 'var(--fg)', background: a.id === activeId && wide ? 'var(--raised)' : 'transparent', boxShadow: a.id === activeId && wide ? 'inset 3px 0 0 var(--accent)' : 'none' }}
          >
            <span style={{ minWidth: 0 }}>
              <span className="d-mono" style={{ display: 'block', fontWeight: 600 }}>{a.code}</span>
              <span className="d-muted" style={{ display: 'block', fontSize: 11, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {[a.year_in_school, a.major].filter(Boolean).join(' · ')}
              </span>
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {r?.note && <span className="d-tag">Note</span>}
              <span className="d-mono" style={{ fontWeight: 600, color: r?.rating != null ? 'var(--fg)' : 'var(--faint)' }}>{r?.rating ?? '–'}</span>
            </span>
          </button>
        )
      })}
    </div>
  )

  const pane = active && (
    <ReviewPane
      key={active.id}
      app={active}
      wide={wide}
      position={`${idx + 1} of ${apps.length}`}
      initial={reviews.get(active.id) ?? { rating: null, note: '' }}
      onBack={() => setOpenId(null)}
      onSave={async (r, goNext) => {
        await saveReviews([{ member_id: member.id, application_id: active.id, rating: r.rating, note: r.note }])
        setReviews((prev) => new Map(prev).set(active.id, r))
        if (goNext) {
          const next = [...apps.slice(idx + 1), ...apps.slice(0, idx)].find((a) => reviews.get(a.id)?.rating == null)
          setOpenId(next?.id ?? null)
        } else if (!wide) setOpenId(null)
      }}
    />
  )

  if (wide) {
    return (
      <div className="d-rc">
        {list}
        {pane ?? <div style={{ padding: 56 }} className="d-faint">Select an application.</div>}
      </div>
    )
  }
  return pane ?? list
}

function ReviewPane({
  app,
  wide,
  position,
  initial,
  onBack,
  onSave,
}: {
  app: AnonApplication
  wide: boolean
  position: string
  initial: MyReview
  onBack: () => void
  onSave: (r: MyReview, goNext: boolean) => Promise<void>
}) {
  const [rating, setRating] = useState<number | null>(initial.rating)
  const [note, setNote] = useState(initial.note)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  // 1-5 sets the score without reaching for the mouse.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement
      if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') return
      if (/^[1-5]$/.test(e.key)) setRating(Number(e.key))
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  const canSave = rating != null || note.trim() !== ''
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

  const questions: [string, string | null][] = [
    ['What are your involvements on and off campus?', app.involvements],
    ['How might your contributions to DSP be informed by the communities that have served you?', app.q_communities],
    ['Describe a personal or professional goal. Why are you pursuing it, and what progress have you made?', app.q_goal],
    ['Why do you want to join DSP?', app.q_why],
  ]
  const facts = [app.year_in_school, app.grad_date, app.major, app.gpa && `GPA ${app.gpa}`, app.rushed_prior && `Rushed before: ${app.rushed_prior}`].filter(Boolean) as string[]

  const body = (
    <div style={{ padding: wide ? '28px 56px 40px' : '20px 20px 24px' }}>
      <div style={{ maxWidth: 680 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
          {wide ? <span className="d-lbl">Applicant</span> : <button className="d-link" onClick={onBack}>‹ My list</button>}
          <span className="d-num d-muted" style={{ fontSize: 11 }}>{position}</span>
        </div>
        <h1 className="d-mono" style={{ fontSize: 30, fontWeight: 600, marginTop: 4 }}>{app.code}</h1>
        <div className="d-muted" style={{ marginTop: 12, padding: '10px 0', borderTop: '2px solid var(--fg)', borderBottom: '1px solid var(--rule)', display: 'flex', flexWrap: 'wrap', gap: '4px 22px', fontSize: 12 }}>
          {facts.map((f) => (
            <span key={f}>{f}</span>
          ))}
        </div>
        {questions.map(([q, a]) => (
          <section key={q} style={{ marginTop: 18 }}>
            <h3 style={{ fontSize: 12, fontWeight: 500, color: 'var(--muted)', lineHeight: 1.4 }}>{q}</h3>
            <p style={{ margin: '5px 0 0', fontSize: 14, lineHeight: 1.65, whiteSpace: 'pre-wrap' }}>{a || '—'}</p>
          </section>
        ))}
      </div>
    </div>
  )

  const score = (
    <aside style={{ borderLeft: wide ? '1px solid var(--rule)' : 0, borderTop: wide ? 0 : '1px solid var(--rule)', padding: wide ? '28px 26px' : '20px 20px 32px', background: 'var(--raised2)' }}>
      <div className="d-lbl">Your score</div>
      <div className="d-segs" style={{ marginTop: 12 }}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} className="d-seg num" style={{ height: 44 }} aria-pressed={rating === n} onClick={() => setRating(n)}>
            {n}
          </button>
        ))}
      </div>
      <div className="d-lbl" style={{ marginTop: 8, display: 'flex', justifyContent: 'space-between' }}>
        <span>Weak</span>
        <span>Strong</span>
      </div>
      <label className="d-lbl" htmlFor="rc-note" style={{ display: 'block', marginTop: 26 }}>
        Note to self <span style={{ textTransform: 'none', letterSpacing: 0 }}>(optional, only you see this)</span>
      </label>
      <textarea id="rc-note" rows={4} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Something to revisit later" style={{ width: '100%', marginTop: 8, padding: '10px 12px', lineHeight: 1.5, resize: 'vertical' }} />
      {error && <p style={{ color: 'var(--danger)', marginTop: 8 }}>{error}</p>}
      <div style={{ marginTop: 18, display: 'flex', flexDirection: 'column', gap: 8 }}>
        <button className="d-btn p" style={{ padding: '11px 0' }} disabled={saving || !canSave} onClick={() => save(true)}>
          Save and next
        </button>
        <button className="d-btn" style={{ padding: '10px 0' }} disabled={saving || !canSave} onClick={() => save(false)}>
          Save
        </button>
      </div>
      {wide && <div className="d-lbl" style={{ marginTop: 16, textTransform: 'none', letterSpacing: 0 }}>Keyboard: press 1–5 to score</div>}
    </aside>
  )

  return (
    <>
      {body}
      {score}
    </>
  )
}
