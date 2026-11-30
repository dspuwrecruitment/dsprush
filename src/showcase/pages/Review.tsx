import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { saveReviews, type RcApplication } from '../../lib/rcTest'
import { useShowcase } from '../data'
import { EmptyState, Icon, Menu, PageHeader, Rating, Ring, stagger, useMedia } from '../ui'

const MEMBER_KEY = 'sc-reviewer'

function savedMember(): string | null {
  try {
    return localStorage.getItem(MEMBER_KEY)
  } catch {
    return null
  }
}

export function ReviewPage() {
  const { rc, loading } = useShowcase()
  const wide = useMedia('(min-width: 1024px)')
  const [memberId, setMemberId] = useState<string | null>(savedMember)
  const [selected, setSelected] = useState<string | null>(null)

  const member = rc.members.find((m) => m.id === memberId) ?? rc.members[0] ?? null

  const mine = useMemo(() => {
    if (!member) return []
    return rc.assignments
      .filter((a) => a.member_id === member.id)
      .map((a) => rc.applications.find((x) => x.id === a.application_id))
      .filter((a): a is RcApplication => !!a)
      .sort((a, b) => a.code.localeCompare(b.code))
  }, [rc, member])

  const review = (appId: string) => rc.reviews.find((r) => r.member_id === member?.id && r.application_id === appId)
  const done = mine.filter((a) => review(a.id)?.rating != null).length
  const firstTodo = mine.find((a) => review(a.id)?.rating == null) ?? mine[0] ?? null
  const activeId = selected ?? (wide ? (firstTodo?.id ?? null) : null)
  const active = mine.find((a) => a.id === activeId) ?? null

  if (!loading && rc.members.length === 0) {
    return (
      <div>
        <PageHeader eyebrow="Review" title="Reviewer view" />
        <EmptyState
          title="No reviewers yet"
          body="Load the sample data from the overview to try the reviewer experience."
          action={<Link to="/showcase" className="sc-btn primary">Go to overview</Link>}
        />
      </div>
    )
  }

  return (
    <div>
      <PageHeader
        eyebrow="Review"
        title="Reviewer view"
        description="What a committee member sees. Names, emails and other reviewers’ scores are never shown."
        actions={
          member && (
            <Menu
              align="right"
              trigger={<><Icon name="user" size={14} /> {member.name} <Icon name="down" size={14} /></>}
              items={rc.members.map((m) => ({
                label: m.name,
                onSelect: () => {
                  setMemberId(m.id)
                  setSelected(null)
                  try {
                    localStorage.setItem(MEMBER_KEY, m.id)
                  } catch {
                    // remembering the reviewer is a convenience
                  }
                },
              }))}
            />
          )
        }
      />

      {mine.length === 0 ? (
        <EmptyState title="Nothing assigned" body="Assign reviewers from the Applications page and they’ll appear here." />
      ) : (
        <div style={{ display: 'grid', gap: 20, gridTemplateColumns: wide ? '300px minmax(0,1fr)' : '1fr', alignItems: 'start' }}>
          {(wide || !active) && (
            <div className="sc-card" style={{ overflow: 'hidden', position: wide ? 'sticky' : 'static', top: 76 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '14px 16px', borderBottom: '1px solid var(--sc-line)' }}>
                <Ring value={done} max={mine.length} size={32} done={done >= mine.length} />
                <div>
                  <p style={{ fontWeight: 550 }}>{done} of {mine.length} reviewed</p>
                  <p className="sc-muted" style={{ fontSize: 12 }}>{mine.length - done === 0 ? 'All done' : `${mine.length - done} to go`}</p>
                </div>
              </div>
              <div className="sc-divide sc-stagger">
                {mine.map((a, i) => {
                  const r = review(a.id)
                  return (
                    <button
                      key={a.id}
                      type="button"
                      className="sc-row hover"
                      onClick={() => setSelected(a.id)}
                      style={{ ...stagger(i), gridTemplateColumns: 'minmax(0,1fr) auto', width: '100%', textAlign: 'left', border: 0, background: a.id === activeId ? 'var(--sc-raised)' : 'transparent', color: 'inherit', padding: '11px 16px' }}
                    >
                      <span style={{ minWidth: 0 }}>
                        <span className="sc-num" style={{ fontWeight: 550, display: 'block' }}>{a.code}</span>
                        <span className="sc-muted" style={{ fontSize: 12, display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {[a.year_in_school, a.major].filter(Boolean).join(' · ')}
                        </span>
                      </span>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        {r?.note && <span className="sc-chip accent" title="You left a note">Note</span>}
                        <span className="sc-num" style={{ width: 22, textAlign: 'right', fontWeight: 600, color: r?.rating != null ? 'var(--sc-text)' : 'var(--sc-faint)' }}>
                          {r?.rating ?? '–'}
                        </span>
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {active && member && (
            <ReviewPanel
              key={active.id}
              app={active}
              memberId={member.id}
              position={`${mine.findIndex((a) => a.id === active.id) + 1} of ${mine.length}`}
              initial={review(active.id)}
              showBack={!wide}
              onBack={() => setSelected(null)}
              nextTodo={() => {
                const idx = mine.findIndex((a) => a.id === active.id)
                return [...mine.slice(idx + 1), ...mine.slice(0, idx)].find((a) => review(a.id)?.rating == null)?.id ?? null
              }}
              onGo={setSelected}
            />
          )}
        </div>
      )}
    </div>
  )
}

function ReviewPanel({
  app,
  memberId,
  position,
  initial,
  showBack,
  onBack,
  nextTodo,
  onGo,
}: {
  app: RcApplication
  memberId: string
  position: string
  initial?: { rating: number | null; note: string }
  showBack: boolean
  onBack: () => void
  nextTodo: () => string | null
  onGo: (id: string | null) => void
}) {
  const { act, busy } = useShowcase()
  const [rating, setRating] = useState<number | null>(initial?.rating ?? null)
  const [note, setNote] = useState(initial?.note ?? '')
  const [noteOpen, setNoteOpen] = useState(!!initial?.note)
  const noteRef = useRef<HTMLTextAreaElement>(null)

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

  const dirty = rating !== (initial?.rating ?? null) || note.trim() !== (initial?.note ?? '')
  const canSave = (rating != null || note.trim() !== '') && dirty

  async function save(advance: boolean) {
    const ok = await act(() => saveReviews([{ member_id: memberId, application_id: app.id, rating, note: note.trim() }]), 'Saved')
    if (ok && advance) onGo(nextTodo())
  }

  const sections: [string, string | null][] = [
    ['What are your involvements on and off campus?', app.involvements],
    ['How might your contributions to DSP be informed by the communities that have served you?', app.q_communities],
    ['Describe a personal or professional goal. Why are you pursuing it, and what progress have you made?', app.q_goal],
    ['Why do you want to join DSP?', app.q_why],
  ]
  const facts = [app.year_in_school, app.grad_date, app.major, app.gpa && `GPA ${app.gpa}`, app.rushed_prior && `Rushed before: ${app.rushed_prior}`].filter(Boolean) as string[]

  return (
    <article className="sc-card" style={{ padding: 'clamp(18px, 4vw, 32px)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 6 }}>
        {showBack ? (
          <button className="sc-btn ghost sm" onClick={onBack}><Icon name="back" size={14} /> List</button>
        ) : (
          <span className="sc-eyebrow">Applicant</span>
        )}
        <span className="sc-muted sc-num" style={{ fontSize: 12 }}>{position}</span>
      </div>
      <h2 className="sc-h1 sc-num" style={{ fontSize: 22 }}>{app.code}</h2>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, margin: '12px 0 28px' }}>
        {facts.map((f) => <span key={f} className="sc-chip">{f}</span>)}
      </div>

      <div style={{ display: 'grid', gap: 28 }}>
        {sections.map(([q, a]) => (
          <section key={q}>
            <h3 className="sc-eyebrow" style={{ marginBottom: 8, textTransform: 'none', letterSpacing: 0, fontSize: 13, fontWeight: 550, color: 'var(--sc-muted)' }}>{q}</h3>
            <p className="sc-prose">{a || '—'}</p>
          </section>
        ))}
      </div>

      <div style={{ marginTop: 36, paddingTop: 24, borderTop: '1px solid var(--sc-line)', display: 'grid', gap: 16, maxWidth: 440 }}>
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8 }}>
            <p className="sc-h2">Your score</p>
            <span className="sc-faint" style={{ fontSize: 12 }}>1 weak · 5 strong · press 1–5</span>
          </div>
          <Rating value={rating} onChange={setRating} label="Score" />
        </div>

        {noteOpen ? (
          <div>
            <label className="sc-label" htmlFor="note">Note to yourself <span className="sc-faint">(only you see this)</span></label>
            <textarea id="note" ref={noteRef} className="sc-input" rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Something to revisit later" autoFocus={!initial?.note} />
          </div>
        ) : (
          <button className="sc-btn ghost sm" style={{ justifySelf: 'start' }} onClick={() => setNoteOpen(true)}>
            <Icon name="plus" size={12} /> Add a note to revisit
          </button>
        )}

        <div style={{ display: 'flex', gap: 8 }}>
          <button className="sc-btn" disabled={busy || !canSave} onClick={() => save(false)}>Save</button>
          <button className="sc-btn primary" disabled={busy || !canSave} onClick={() => save(true)}>Save and next</button>
        </div>
      </div>
    </article>
  )
}
