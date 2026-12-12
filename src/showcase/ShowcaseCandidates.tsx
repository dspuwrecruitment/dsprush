import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { classStanding, gradLabel } from '../lib/classStanding'
import { fetchCandidates } from '../lib/candidates'
import { INTERVIEW_AREAS, INTERVIEW_TYPES, submitInterview, type InterviewType } from '../lib/interviews'
import { photoSrc } from '../lib/photo'
import { SHOWCASE_COMMENT_TAG } from '../lib/featureFlags'
import { supabase } from '../lib/supabase'
import { SENTIMENTS, type Candidate, type Sentiment, type Submitter } from '../lib/types'
import { ThemeProvider, ThemeToggle } from './Theme'

const NAME_KEY = 'dsprush_interviewer_name'

function savedName() {
  try {
    return localStorage.getItem(NAME_KEY) ?? ''
  } catch {
    return ''
  }
}

const initials = (c: Candidate) => `${c.first_name[0] ?? ''}${c.last_name[0] ?? ''}`

function Avatar({ c, size }: { c: Candidate; size: number }) {
  const src = photoSrc(c.photo_url, size * 3)
  const [failed, setFailed] = useState(false)
  return (
    <div className="d-avatar" style={{ width: size, height: size, fontSize: size * 0.3 }}>
      {src && !failed ? <img src={src} alt="" loading="lazy" onError={() => setFailed(true)} /> : initials(c)}
    </div>
  )
}

export function ShowcaseCandidates({ onBack }: { onBack: () => void }) {
  const [candidates, setCandidates] = useState<Candidate[]>([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<Candidate | null>(null)

  useEffect(() => {
    fetchCandidates('demo').then((c) => {
      setCandidates(c)
      setLoading(false)
    })
  }, [])

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase()
    return q ? candidates.filter((c) => `${c.first_name} ${c.last_name}`.toLowerCase().includes(q)) : candidates
  }, [candidates, query])

  return (
    <ThemeProvider>
      <header className="d-top">
        <div className="d-brand">
          DSP Rush
          <span className="d-lbl" style={{ border: '1px solid var(--rule)', padding: '3px 7px' }}>
            Candidates
          </span>
        </div>
        <div className="d-top-right">
          <Link to="/admin-test" className="d-link">
            SVP view
          </Link>
          <button className="d-link" onClick={onBack}>
            Back to roles
          </button>
          <ThemeToggle />
        </div>
      </header>
      <main className="d-page">
        <div className="d-pagehead">
          <div>
            <div className="d-lbl">People</div>
            <h1 className="d-h1" style={{ marginTop: 6 }}>
              Candidates <span className="d-num d-faint" style={{ fontSize: 16, fontWeight: 400 }}>{candidates.length || ''}</span>
            </h1>
          </div>
          <input className="d-input" style={{ width: 'min(320px, 100%)' }} value={query} onChange={(e) => setQuery(e.target.value)} placeholder={`Search ${candidates.length || ''} candidates`} aria-label="Search candidates" />
        </div>
        <div style={{ borderTop: '2px solid var(--fg)', paddingTop: 16 }}>
          {loading && <p className="d-faint">Loading…</p>}
          {!loading && shown.length === 0 && <p className="d-faint">No candidates found.</p>}
          <div className="d-grid">
            {shown.map((c) => (
              <button key={c.id} className="d-card" onClick={() => setSelected(c)}>
                <Avatar c={c} size={88} />
                <div style={{ marginTop: 10, fontSize: 13, fontWeight: 500, lineHeight: 1.3 }}>
                  {c.first_name} {c.last_name}
                </div>
              </button>
            ))}
          </div>
        </div>
      </main>
      {selected && <Profile key={selected.id} candidate={selected} onClose={() => setSelected(null)} />}
    </ThemeProvider>
  )
}

function Profile({ candidate: c, onClose }: { candidate: Candidate; onClose: () => void }) {
  const [mode, setMode] = useState<'view' | 'form' | 'comment' | 'done' | 'commentDone'>('view')
  return (
    <>
      <div className="d-dim" onMouseDown={onClose} />
      <div className="d-panel" role="dialog" aria-modal="true" aria-label={`${c.first_name} ${c.last_name}`}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 20px', borderBottom: '1px solid var(--rule)' }}>
          <span className="d-lbl">{mode === 'form' ? 'Interview feedback' : mode === 'comment' ? 'Comment' : 'Candidate'}</span>
          <button className="d-link" style={{ color: 'var(--muted)' }} onClick={onClose}>
            CLOSE
          </button>
        </div>
        <div style={{ padding: '24px 24px 28px' }}>
          {mode !== 'form' && mode !== 'comment' && (
            <div style={{ textAlign: 'center' }}>
              <Avatar c={c} size={132} />
              <h2 style={{ fontSize: 22, fontWeight: 600, marginTop: 16 }}>
                {c.first_name} {c.last_name}
              </h2>
              <div className="d-muted" style={{ marginTop: 4 }}>
                {[c.major, [c.grad_quarter, c.grad_year].filter(Boolean).join(' ')].filter(Boolean).join(' · ') || 'Details not set'}
              </div>
              <div style={{ marginTop: 20, display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', borderTop: '1px solid var(--rule)', borderBottom: '1px solid var(--rule)' }}>
                <div style={{ padding: '10px 0', borderRight: '1px solid var(--rule)' }}>
                  <div className="d-lbl">Standing</div>
                  <div style={{ marginTop: 3, fontWeight: 600 }}>{classStanding(c.grad_year) ?? '—'}</div>
                </div>
                <div style={{ padding: '10px 0' }}>
                  <div className="d-lbl">Graduation</div>
                  <div style={{ marginTop: 3, fontWeight: 600 }}>{c.grad_year ? gradLabel(c).split(' (')[0] : '—'}</div>
                </div>
              </div>
            </div>
          )}
          {mode === 'view' && (
            <div style={{ marginTop: 20 }}>
              <button className="d-btn p" style={{ width: '100%', height: 48 }} onClick={() => setMode('form')}>
                Submit interview feedback
              </button>
              <button className="d-btn" style={{ width: '100%', height: 48, marginTop: 10 }} onClick={() => setMode('comment')}>
                Add a comment
              </button>
            </div>
          )}
          {mode === 'comment' && <CommentForm candidate={c} onCancel={() => setMode('view')} onDone={() => setMode('commentDone')} />}
          {mode === 'commentDone' && (
            <div style={{ marginTop: 24, textAlign: 'center' }}>
              <h3 style={{ fontSize: 18, fontWeight: 600 }}>Comment submitted</h3>
              <p className="d-muted" style={{ marginTop: 6 }}>Thanks for weighing in on {c.first_name}.</p>
              <button className="d-btn p" style={{ width: '100%', height: 44, marginTop: 18 }} onClick={onClose}>
                Done
              </button>
            </div>
          )}
          {mode === 'form' && <FeedbackForm candidate={c} onCancel={() => setMode('view')} onDone={() => setMode('done')} />}
          {mode === 'done' && (
            <div style={{ marginTop: 24, textAlign: 'center' }}>
              <h3 style={{ fontSize: 18, fontWeight: 600 }}>Feedback submitted</h3>
              <p className="d-muted" style={{ marginTop: 6 }}>Thanks for interviewing {c.first_name}.</p>
              <button className="d-btn p" style={{ width: '100%', height: 44, marginTop: 18 }} onClick={onClose}>
                Done
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  )
}

function FeedbackForm({ candidate, onCancel, onDone }: { candidate: Candidate; onCancel: () => void; onDone: () => void }) {
  const [name, setName] = useState(savedName)
  const [type, setType] = useState<InterviewType | null>(null)
  const [scores, setScores] = useState<Record<string, number>>({})
  const [notes, setNotes] = useState('')
  const [notesOpen, setNotesOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const ready = name.trim() && type && INTERVIEW_AREAS.every((a) => scores[a.key])

  async function submit() {
    if (!ready || !type) {
      setError('Add your name, pick the interview type and score all three areas.')
      return
    }
    setSaving(true)
    setError('')
    try {
      await submitInterview({
        candidate_key: candidate.id,
        interviewer: name.trim(),
        interview_type: type,
        contribution: scores.contribution,
        collaboration: scores.collaboration,
        answer_quality: scores.answer_quality,
        notes: notes.trim(),
      })
      try {
        localStorage.setItem(NAME_KEY, name.trim())
      } catch {
        // remembering the name is a convenience only
      }
      onDone()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong. Try again.')
      setSaving(false)
    }
  }

  return (
    <div>
      <h2 style={{ fontSize: 22, fontWeight: 600 }}>
        {candidate.first_name} {candidate.last_name}
      </h2>
      <div className="d-muted" style={{ fontSize: 13, marginTop: 2 }}>
        {[candidate.major, [candidate.grad_quarter, candidate.grad_year].filter(Boolean).join(' ')].filter(Boolean).join(' · ')}
      </div>

      <div style={{ marginTop: 20, borderTop: '2px solid var(--fg)', paddingTop: 16 }}>
        <label className="d-lbl" htmlFor="iv-name" style={{ display: 'block', marginBottom: 7 }}>
          Your name
        </label>
        <input id="iv-name" className="d-input" style={{ width: '100%', height: 44 }} value={name} onChange={(e) => setName(e.target.value)} placeholder="First and last name" autoComplete="name" />
      </div>

      <div style={{ marginTop: 18 }}>
        <div className="d-lbl" style={{ marginBottom: 7 }}>
          Which interview was this?
        </div>
        <div className="d-segs">
          {INTERVIEW_TYPES.map((t) => (
            <button key={t.value} className="d-seg" style={{ height: 42 }} aria-pressed={type === t.value} onClick={() => setType(t.value)}>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {INTERVIEW_AREAS.map((a) => (
        <div key={a.key} style={{ marginTop: 18 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <span className="d-lbl">{a.label}</span>
            <span className="d-num d-faint" style={{ fontSize: 11 }}>{scores[a.key] ? `${scores[a.key]} of 5` : 'Not scored'}</span>
          </div>
          <div className="d-segs" style={{ marginTop: 7 }}>
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} className="d-seg num" style={{ height: 42 }} aria-pressed={scores[a.key] === n} onClick={() => setScores((p) => ({ ...p, [a.key]: n }))}>
                {n}
              </button>
            ))}
          </div>
        </div>
      ))}

      {notesOpen ? (
        <div style={{ marginTop: 18 }}>
          <label className="d-lbl" htmlFor="iv-notes" style={{ display: 'block', marginBottom: 7 }}>
            Notes <span style={{ textTransform: 'none', letterSpacing: 0 }}>(optional)</span>
          </label>
          <textarea id="iv-notes" rows={4} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Reasoning, standout moments" autoFocus style={{ width: '100%', padding: '10px 12px', lineHeight: 1.5, resize: 'vertical' }} />
        </div>
      ) : (
        <button className="d-link" style={{ marginTop: 18, fontSize: 13 }} onClick={() => setNotesOpen(true)}>
          + Add notes <span className="d-faint">(optional)</span>
        </button>
      )}

      {error && <p style={{ color: 'var(--danger)', marginTop: 12 }}>{error}</p>}
      <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
        <button className="d-btn" style={{ flex: 1, height: 46 }} onClick={onCancel}>
          Cancel
        </button>
        <button className="d-btn p" style={{ flex: 2, height: 46 }} disabled={saving} onClick={submit}>
          {saving ? 'Submitting…' : 'Submit feedback'}
        </button>
      </div>
    </div>
  )
}

const LAST_SUBMITTER_KEY = 'dsprush_last_submitter_id'

function CommentForm({ candidate, onCancel, onDone }: { candidate: Candidate; onCancel: () => void; onDone: () => void }) {
  const [submitters, setSubmitters] = useState<Submitter[]>([])
  const [submitterId, setSubmitterId] = useState('')
  const [sentiment, setSentiment] = useState<Sentiment | null>(null)
  const [text, setText] = useState('')
  const [knowsOutsideRush, setKnowsOutsideRush] = useState(false)
  const [wasCoffeeChat, setWasCoffeeChat] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    supabase
      .from('submitters')
      .select('*')
      .eq('active', true)
      .order('name')
      .then(({ data }) => {
        setSubmitters(data ?? [])
        try {
          const last = localStorage.getItem(LAST_SUBMITTER_KEY)
          if (last && data?.some((s) => s.id === last)) setSubmitterId(last)
        } catch {
          // remembering who you are is a convenience only
        }
      })
  }, [])

  async function submit() {
    if (!sentiment || !submitterId) {
      setError('Select who you are and a sentiment before submitting.')
      return
    }
    setSaving(true)
    setError('')
    const { error: insertError } = await supabase.from('comments').insert({
      candidate_id: candidate.id,
      submitter_id: submitterId,
      sentiment,
      comment_text: SHOWCASE_COMMENT_TAG + text.trim(),
      knows_outside_rush: knowsOutsideRush,
      was_coffee_chat: wasCoffeeChat,
    })
    if (insertError) {
      setError('Something went wrong. Try again.')
      setSaving(false)
      return
    }
    try {
      localStorage.setItem(LAST_SUBMITTER_KEY, submitterId)
    } catch {
      // convenience only
    }
    onDone()
  }

  return (
    <div>
      <h2 style={{ fontSize: 22, fontWeight: 600 }}>
        {candidate.first_name} {candidate.last_name}
      </h2>
      <div style={{ marginTop: 20, borderTop: '2px solid var(--fg)', paddingTop: 16 }}>
        <div className="d-lbl" style={{ marginBottom: 7 }}>Sentiment</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {SENTIMENTS.map((s) => (
            <button key={s.value} className="d-seg" style={{ flex: '1 1 auto', padding: '0 12px', marginLeft: 0 }} aria-pressed={sentiment === s.value} onClick={() => setSentiment(s.value)}>
              {s.label}
            </button>
          ))}
        </div>
      </div>
      <div style={{ marginTop: 18 }}>
        <label className="d-lbl" htmlFor="cm-text" style={{ display: 'block', marginBottom: 7 }}>Comment</label>
        <textarea id="cm-text" rows={4} value={text} onChange={(e) => setText(e.target.value)} placeholder="Share your thoughts..." style={{ width: '100%', padding: '10px 12px', lineHeight: 1.5, resize: 'vertical' }} />
      </div>
      <label style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 16, fontSize: 13 }}>
        <input type="checkbox" checked={knowsOutsideRush} onChange={(e) => setKnowsOutsideRush(e.target.checked)} />
        Do you know this candidate outside of rush?
      </label>
      <label style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 10, fontSize: 13 }}>
        <input type="checkbox" checked={wasCoffeeChat} onChange={(e) => setWasCoffeeChat(e.target.checked)} />
        Was this a DSP Coffee Chat?
      </label>
      <div style={{ marginTop: 18 }}>
        <label className="d-lbl" htmlFor="cm-who" style={{ display: 'block', marginBottom: 7 }}>Who is submitting this comment?</label>
        <select id="cm-who" value={submitterId} onChange={(e) => setSubmitterId(e.target.value)} className="d-input" style={{ width: '100%', height: 44 }}>
          <option value="">Select your name</option>
          {submitters.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>
      </div>
      {error && <p style={{ color: 'var(--danger)', marginTop: 12 }}>{error}</p>}
      <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
        <button className="d-btn" style={{ flex: 1, height: 46 }} onClick={onCancel}>Cancel</button>
        <button className="d-btn p" style={{ flex: 2, height: 46 }} disabled={saving} onClick={submit}>{saving ? 'Submitting…' : 'Submit'}</button>
      </div>
    </div>
  )
}
