import { useMemo, useState } from 'react'
import { gradLabel } from '../../lib/classStanding'
import { INTERVIEW_AREAS, INTERVIEW_TYPES, submitInterview, type InterviewType } from '../../lib/interviews'
import type { Candidate } from '../../lib/types'
import { useShowcase } from '../data'
import { Avatar, Icon, PageHeader, Rating, Ring, SearchField, Sheet, stagger } from '../ui'

const NAME_KEY = 'sc-interviewer'
// Three interviewers per type is the target for each candidate.
const TARGET = 6

function savedName() {
  try {
    return localStorage.getItem(NAME_KEY) ?? ''
  } catch {
    return ''
  }
}

export function InterviewsPage() {
  const { candidates, interviews } = useShowcase()
  const [query, setQuery] = useState('')
  const [openId, setOpenId] = useState<string | null>(null)

  const q = query.trim().toLowerCase()
  const rows = useMemo(
    () =>
      candidates
        .filter((c) => !q || `${c.first_name} ${c.last_name} ${c.major ?? ''}`.toLowerCase().includes(q))
        .map((c) => {
          const mine = interviews.filter((i) => i.candidate_key === c.id)
          return { c, personal: mine.filter((i) => i.interview_type === 'personal').length, professional: mine.filter((i) => i.interview_type === 'professional').length }
        }),
    [candidates, interviews, q],
  )
  const open = candidates.find((c) => c.id === openId) ?? null

  return (
    <div>
      <PageHeader
        eyebrow="Interviews"
        title="Record feedback"
        description="Open a candidate, choose which interview you ran, and score the three areas. It goes straight into the holistic review."
      />
      <div style={{ marginBottom: 14 }}>
        <SearchField value={query} onChange={setQuery} placeholder="Search candidates" />
      </div>

      <div className="sc-card sc-divide sc-stagger" style={{ overflow: 'hidden' }}>
        {rows.map(({ c, personal, professional }, i) => (
          <div
            key={c.id}
            className="sc-row hover"
            role="button"
            tabIndex={0}
            onClick={() => setOpenId(c.id)}
            onKeyDown={(e) => e.key === 'Enter' && setOpenId(c.id)}
            style={{ ...stagger(i), gridTemplateColumns: 'auto minmax(0,1fr) auto auto' }}
          >
            <Avatar name={`${c.first_name} ${c.last_name}`} />
            <div style={{ minWidth: 0 }}>
              <p style={{ fontWeight: 550 }}>{c.first_name} {c.last_name}</p>
              <p className="sc-muted" style={{ fontSize: 12 }}>{[c.major, gradLabel(c)].filter(Boolean).join(' · ')}</p>
            </div>
            <span className="sc-muted sc-num" style={{ fontSize: 12, textAlign: 'right' }}>
              {personal} personal · {professional} professional
            </span>
            <Ring value={personal + professional} max={TARGET} size={24} done={personal + professional >= TARGET} />
          </div>
        ))}
        {rows.length === 0 && <p className="sc-muted" style={{ padding: 20 }}>No candidates match “{query}”.</p>}
      </div>

      <FeedbackSheet candidate={open} onClose={() => setOpenId(null)} />
    </div>
  )
}

function FeedbackSheet({ candidate, onClose }: { candidate: Candidate | null; onClose: () => void }) {
  const [last, setLast] = useState<Candidate | null>(null)
  if (candidate && candidate !== last) setLast(candidate)
  const c = candidate ?? last
  if (!c) return null
  // Remount per candidate so the form always starts clean.
  return (
    <Sheet open={!!candidate} onClose={onClose} title={`${c.first_name} ${c.last_name}`} subtitle={[c.major, gradLabel(c)].filter(Boolean).join(' · ')}>
      <FeedbackForm key={c.id} candidate={c} onDone={onClose} />
    </Sheet>
  )
}

function FeedbackForm({ candidate, onDone }: { candidate: Candidate; onDone: () => void }) {
  const { act, busy } = useShowcase()
  const [name, setName] = useState(savedName)
  const [type, setType] = useState<InterviewType | null>(null)
  const [scores, setScores] = useState<Record<string, number>>({})
  const [notes, setNotes] = useState('')
  const [notesOpen, setNotesOpen] = useState(false)

  const ready = name.trim() && type && INTERVIEW_AREAS.every((a) => scores[a.key])
  const missing = [!name.trim() && 'your name', !type && 'the interview type', !INTERVIEW_AREAS.every((a) => scores[a.key]) && 'all three scores'].filter(Boolean)

  async function submit() {
    if (!ready || !type) return
    const ok = await act(
      () =>
        submitInterview({
          candidate_key: candidate.id,
          interviewer: name.trim(),
          interview_type: type,
          contribution: scores.contribution,
          collaboration: scores.collaboration,
          answer_quality: scores.answer_quality,
          notes: notes.trim(),
        }),
      `Feedback for ${candidate.first_name} submitted`,
    )
    if (ok) {
      try {
        localStorage.setItem(NAME_KEY, name.trim())
      } catch {
        // convenience only
      }
      onDone()
    }
  }

  return (
    <div style={{ display: 'grid', gap: 24 }}>
      <div>
        <label className="sc-label" htmlFor="iv-name">Your name</label>
        <input id="iv-name" className="sc-input" value={name} onChange={(e) => setName(e.target.value)} placeholder="First and last name" autoComplete="name" />
      </div>

      <div>
        <p className="sc-label">Which interview was this?</p>
        <div className="sc-seg" role="group" aria-label="Interview type">
          {INTERVIEW_TYPES.map((t) => (
            <button key={t.value} aria-pressed={type === t.value} onClick={() => setType(t.value)}>{t.label}</button>
          ))}
        </div>
      </div>

      {INTERVIEW_AREAS.map((a) => (
        <div key={a.key}>
          <p className="sc-label">{a.label}</p>
          <Rating value={scores[a.key] ?? null} onChange={(n) => setScores((p) => ({ ...p, [a.key]: n }))} label={a.label} />
        </div>
      ))}

      {notesOpen ? (
        <div>
          <label className="sc-label" htmlFor="iv-notes">Notes <span className="sc-faint">(optional)</span></label>
          <textarea id="iv-notes" className="sc-input" rows={4} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Reasoning, standout moments" autoFocus />
        </div>
      ) : (
        <button className="sc-btn ghost sm" style={{ justifySelf: 'start' }} onClick={() => setNotesOpen(true)}>
          <Icon name="plus" size={12} /> Add notes
        </button>
      )}

      <div>
        <button className="sc-btn primary" style={{ width: '100%', height: 40 }} disabled={busy || !ready} onClick={submit}>
          Submit feedback
        </button>
        {!ready && <p className="sc-faint" style={{ fontSize: 12, marginTop: 8, textAlign: 'center' }}>Still needed: {missing.join(', ')}.</p>}
      </div>
    </div>
  )
}
