import { useMemo, useState } from 'react'
import { mapRows } from '../../lib/rcImport'
import {
  addApplications,
  matchApplications,
  planAssignments,
  REVIEWS_PER_APPLICATION,
  removeApplication,
  replaceAssignments,
  saveReviews,
  setApplicationLink,
  setAssignment,
  type RcApplication,
  type RcApplicationInput,
} from '../../lib/rcTest'
import { useShowcase } from '../data'
import { ConfirmButton, Dialog, EmptyState, Icon, Menu, PageHeader, SearchField, Sheet, stagger, useToast } from '../ui'

export function ApplicationsPage() {
  const { rc, candidates, act, busy, loading, loadSamples } = useShowcase()
  const toast = useToast()
  const [query, setQuery] = useState('')
  const [openId, setOpenId] = useState<string | null>(null)
  const [importing, setImporting] = useState(false)

  const match = useMemo(() => matchApplications(candidates, rc.applications), [candidates, rc.applications])
  const matchedIds = useMemo(() => new Set(Array.from(match.byCandidate.values()).map((a) => a.id)), [match])

  const q = query.trim().toLowerCase()
  const rows = rc.applications.filter(
    (a) => !q || `${a.first_name} ${a.last_name} ${a.code} ${a.major ?? ''}`.toLowerCase().includes(q),
  )
  const open = rc.applications.find((a) => a.id === openId) ?? null

  function autoAssign() {
    const { remove, add, short } = planAssignments(rc)
    return act(
      () => replaceAssignments(remove, add),
      short ? `Assigned. ${short} applicant${short === 1 ? '' : 's'} couldn’t reach three reviewers.` : 'Every applicant now has three reviewers',
    )
  }

  function fillRatings() {
    const have = new Set(rc.reviews.map((r) => `${r.member_id}:${r.application_id}`))
    const rows = rc.assignments
      .filter((a) => !have.has(`${a.member_id}:${a.application_id}`) && Math.random() < 0.7)
      .map((a) => ({ ...a, rating: 1 + Math.floor(Math.random() * 5), note: '' }))
    if (!rows.length) return toast('Nothing left to score')
    return act(() => saveReviews(rows), `Added ${rows.length} sample scores`)
  }

  return (
    <div>
      <PageHeader
        eyebrow="Setup"
        title="Applications"
        description="Applicant names and emails are only visible here. Reviewers see a code instead."
        actions={
          <>
            <button className="sc-btn" onClick={() => setImporting(true)}>
              <span style={{ width: 14, height: 14 }}><Icon name="upload" size={14} /></span>
              Import CSV
            </button>
            <button className="sc-btn primary" disabled={busy || !rc.applications.length || !rc.members.length} onClick={autoAssign}>
              Auto-assign reviewers
            </button>
            <Menu
              align="right"
              className="sc-btn icon"
              ariaLabel="More actions"
              trigger={<Icon name="dots" />}
              items={[
                { label: 'Load sample data', onSelect: loadSamples, disabled: rc.applications.length > 0 },
                { label: 'Add sample scores', onSelect: fillRatings, disabled: rc.assignments.length === 0 },
              ]}
            />
          </>
        }
      />

      {rc.applications.length > 0 && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14, flexWrap: 'wrap' }}>
          <SearchField value={query} onChange={setQuery} placeholder="Search applicants" />
          <span className="sc-muted sc-num" style={{ fontSize: 13 }}>
            {rows.length} of {rc.applications.length}
          </span>
        </div>
      )}

      {!loading && rc.applications.length === 0 ? (
        <EmptyState
          title="No applications yet"
          body="Import the CSV from your Google Form responses, or load sample data to look around."
          action={
            <div style={{ display: 'inline-flex', gap: 8 }}>
              <button className="sc-btn primary" onClick={() => setImporting(true)}>Import CSV</button>
              <button className="sc-btn" disabled={busy} onClick={loadSamples}>Load sample data</button>
            </div>
          }
        />
      ) : (
        <div className="sc-card" style={{ overflow: 'hidden' }}>
          <div className="sc-row sc-head sc-cols-app hide-sm" style={{ padding: '10px 16px' }}>
            <span>Applicant</span>
            <span>Reviewers</span>
            <span style={{ textAlign: 'right' }}>Scored</span>
            <span />
          </div>
          <div className="sc-divide sc-stagger">
            {rows.map((a, i) => (
              <AppRow key={a.id} app={a} index={i} linked={matchedIds.has(a.id)} onOpen={() => setOpenId(a.id)} />
            ))}
          </div>
          {rows.length === 0 && <p className="sc-muted" style={{ padding: 20 }}>No applicants match “{query}”.</p>}
        </div>
      )}

      <ApplicationSheet app={open} onClose={() => setOpenId(null)} />
      <ImportDialog
        open={importing}
        onClose={() => setImporting(false)}
        onImport={async (inputs) => {
          const ok = await act(() => addApplications(inputs, rc.applications.map((a) => a.code)), `Imported ${inputs.length} application${inputs.length === 1 ? '' : 's'}`)
          if (ok) setImporting(false)
        }}
      />
    </div>
  )
}

function AppRow({ app, index, linked, onOpen }: { app: RcApplication; index: number; linked: boolean; onOpen: () => void }) {
  const { rc, act, busy } = useShowcase()
  const assigned = rc.assignments.filter((a) => a.application_id === app.id)
  const conflicted = new Set(rc.conflicts.filter((c) => c.application_id === app.id).map((c) => c.member_id))
  const taken = new Set(assigned.map((a) => a.member_id))
  const scored = rc.reviews.filter((r) => r.application_id === app.id && r.rating != null).length
  const name = (id: string) => rc.members.find((m) => m.id === id)?.name ?? 'Unknown'
  const short = assigned.length < REVIEWS_PER_APPLICATION

  return (
    <div
      className="sc-row hover sc-cols-app"
      style={stagger(index)}
      onClick={onOpen}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && onOpen()}
    >
      <div className="a-name" style={{ minWidth: 0 }}>
        <p style={{ fontWeight: 550 }}>
          {app.first_name} {app.last_name}
        </p>
        <p className="sc-muted" style={{ fontSize: 12, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {[app.major, app.grad_date].filter(Boolean).join(' · ')}
          {!linked && <span style={{ color: 'var(--sc-accent)' }}> · no candidate match</span>}
        </p>
      </div>
      <div className="a-rev" style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }} onClick={(e) => e.stopPropagation()}>
        {assigned.map((a) => (
          <span key={a.member_id} className="sc-chip">
            {name(a.member_id)}
            <button type="button" aria-label={`Remove ${name(a.member_id)}`} disabled={busy} onClick={() => act(() => setAssignment(a, false))}>
              <Icon name="x" size={12} />
            </button>
          </span>
        ))}
        <Menu
          className="sc-btn ghost sm"
          trigger={<><Icon name="plus" size={12} /> Reviewer</>}
          items={rc.members
            .filter((m) => !taken.has(m.id) && !conflicted.has(m.id))
            .map((m) => ({ label: m.name, onSelect: () => act(() => setAssignment({ member_id: m.id, application_id: app.id }, true)) }))}
          empty="Everyone eligible is assigned"
        />
      </div>
      <span className="sc-num a-score" style={{ textAlign: 'right', color: short ? 'var(--sc-accent)' : 'var(--sc-muted)' }}>
        {scored}/{assigned.length}
      </span>
      <span className="a-go" style={{ color: 'var(--sc-faint)', width: 16, height: 16 }}><Icon name="chevron" /></span>
    </div>
  )
}

function ApplicationSheet({ app, onClose }: { app: RcApplication | null; onClose: () => void }) {
  const { rc, candidates, act } = useShowcase()
  // Keep the last application while the sheet animates out.
  const [last, setLast] = useState<RcApplication | null>(null)
  if (app && app !== last) setLast(app)
  const a = app ?? last
  if (!a) return null

  const candidate = candidates.find((c) => matchApplications(candidates, rc.applications).byCandidate.get(c.id)?.id === a.id)
  const reviewers = rc.assignments
    .filter((x) => x.application_id === a.id)
    .map((x) => ({
      name: rc.members.find((m) => m.id === x.member_id)?.name ?? 'Unknown',
      rating: rc.reviews.find((r) => r.member_id === x.member_id && r.application_id === x.application_id)?.rating ?? null,
    }))

  const fields: [string, string | null][] = [
    ['Year in school', a.year_in_school],
    ['Intended graduation', a.grad_date],
    ['Major', a.major],
    ['GPA', a.gpa],
    ['Rushed before', a.rushed_prior],
  ]
  const essays: [string, string | null][] = [
    ['Involvements on and off campus', a.involvements],
    ['Communities and groups that have served you', a.q_communities],
    ['A personal or professional goal', a.q_goal],
    ['Why DSP', a.q_why],
  ]

  return (
    <Sheet
      open={!!app}
      onClose={onClose}
      title={`${a.first_name} ${a.last_name}`.trim() || a.code}
      subtitle={<>{a.email || 'No email'} · <span className="sc-num">{a.code}</span></>}
      footer={
        <ConfirmButton
          label="Delete application"
          confirmLabel="Click again to delete"
          onConfirm={async () => {
            if (await act(() => removeApplication(a.id), 'Application deleted')) onClose()
          }}
        />
      }
    >
      <div style={{ display: 'grid', gap: 24 }}>
        <section>
          <p className="sc-eyebrow" style={{ marginBottom: 8 }}>Candidate profile</p>
          <Menu
            className="sc-btn"
            trigger={<>{candidate ? `${candidate.first_name} ${candidate.last_name}` : 'Not linked'} <Icon name="down" size={14} /></>}
            items={[
              { label: 'Match automatically', hint: 'email, then name', onSelect: () => act(() => setApplicationLink(a.id, null), 'Link removed') },
              ...candidates.map((c) => ({ label: `${c.first_name} ${c.last_name}`, hint: c.email ?? undefined, onSelect: () => act(() => setApplicationLink(a.id, c.id), 'Linked') })),
            ]}
          />
        </section>

        <section>
          <p className="sc-eyebrow" style={{ marginBottom: 8 }}>Reviewers</p>
          {reviewers.length === 0 ? (
            <p className="sc-muted">No reviewers assigned yet.</p>
          ) : (
            <div className="sc-divide">
              {reviewers.map((r) => (
                <div key={r.name} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0' }}>
                  <span>{r.name}</span>
                  <span className="sc-num" style={{ color: r.rating != null ? 'var(--sc-text)' : 'var(--sc-faint)', fontWeight: r.rating != null ? 600 : 400 }}>
                    {r.rating ?? 'Not scored'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0,1fr))', gap: '14px 20px' }}>
          {fields.map(([k, v]) => (
            <div key={k}>
              <p className="sc-eyebrow">{k}</p>
              <p>{v || '—'}</p>
            </div>
          ))}
        </section>

        {essays.map(([k, v]) => (
          <section key={k}>
            <p className="sc-eyebrow" style={{ marginBottom: 6 }}>{k}</p>
            <p className="sc-prose">{v || '—'}</p>
          </section>
        ))}
      </div>
    </Sheet>
  )
}

function ImportDialog({ open, onClose, onImport }: { open: boolean; onClose: () => void; onImport: (rows: RcApplicationInput[]) => void }) {
  const [text, setText] = useState('')
  const [fileName, setFileName] = useState('')
  const [drag, setDrag] = useState(false)
  const { inputs, unmapped } = useMemo(() => mapRows(text), [text])

  async function read(file: File | undefined) {
    if (!file) return
    setFileName(file.name)
    setText(await file.text())
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Import applications"
      footer={
        <>
          <button className="sc-btn" onClick={onClose}>Cancel</button>
          <button className="sc-btn primary" disabled={inputs.length === 0} onClick={() => onImport(inputs)}>
            {inputs.length ? `Import ${inputs.length}` : 'Import'}
          </button>
        </>
      }
    >
      <p className="sc-muted" style={{ marginBottom: 14 }}>
        In Google Sheets, choose File, Download, then CSV. Columns are matched by their header text, and name and email stay with the chair.
      </p>
      <label
        onDragOver={(e) => {
          e.preventDefault()
          setDrag(true)
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDrag(false)
          read(e.dataTransfer.files[0])
        }}
        style={{
          display: 'grid', placeItems: 'center', gap: 4, padding: '28px 16px', textAlign: 'center', cursor: 'pointer', borderRadius: 10,
          border: `1px dashed ${drag ? 'var(--sc-accent)' : 'var(--sc-line-strong)'}`, background: drag ? 'var(--sc-accent-soft)' : 'transparent',
          transition: 'background-color 200ms, border-color 200ms',
        }}
      >
        <span style={{ fontWeight: 550 }}>{fileName || 'Choose a file or drop it here'}</span>
        <span className="sc-faint" style={{ fontSize: 12 }}>.csv, .tsv or .txt</span>
        <input type="file" accept=".csv,.tsv,.txt,text/csv,text/tab-separated-values,text/plain" hidden onChange={(e) => read(e.target.files?.[0])} />
      </label>
      {text && (
        <p className="sc-muted" style={{ marginTop: 12, fontSize: 13 }}>
          Found {inputs.length} application{inputs.length === 1 ? '' : 's'}.
          {unmapped.length > 0 && <> Skipping: {unmapped.join(', ')}.</>}
        </p>
      )}
    </Dialog>
  )
}
