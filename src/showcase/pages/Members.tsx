import { useState } from 'react'
import { addMember, removeMember, setConflict, type RcMember } from '../../lib/rcTest'
import { useShowcase } from '../data'
import { Avatar, ConfirmButton, EmptyState, PageHeader, Ring, SearchField, Sheet, stagger } from '../ui'

export function MembersPage() {
  const { rc, act, busy, loading, loadSamples } = useShowcase()
  const [name, setName] = useState('')
  const [openId, setOpenId] = useState<string | null>(null)
  const open = rc.members.find((m) => m.id === openId) ?? null

  async function add() {
    const n = name.trim()
    if (!n) return
    if (await act(() => addMember(n), `${n} added`)) setName('')
  }

  return (
    <div>
      <PageHeader
        eyebrow="Setup"
        title="Committee"
        description="Add reviewers, then mark anyone who knows an applicant. A conflicted reviewer is never assigned that person."
      />

      <form
        style={{ display: 'flex', gap: 8, marginBottom: 16, maxWidth: 420 }}
        onSubmit={(e) => {
          e.preventDefault()
          add()
        }}
      >
        <input className="sc-input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Add a reviewer" aria-label="Reviewer name" />
        <button className="sc-btn primary" type="submit" disabled={busy || !name.trim()}>Add</button>
      </form>

      {!loading && rc.members.length === 0 ? (
        <EmptyState
          title="No reviewers yet"
          body="Add the first reviewer above, or load sample data to see a full committee."
          action={<button className="sc-btn" disabled={busy} onClick={loadSamples}>Load sample data</button>}
        />
      ) : (
        <div className="sc-card sc-divide sc-stagger" style={{ overflow: 'hidden' }}>
          {rc.members.map((m, i) => {
            const assigned = rc.assignments.filter((a) => a.member_id === m.id).length
            const done = rc.reviews.filter((r) => r.member_id === m.id && r.rating != null).length
            const conflicts = rc.conflicts.filter((c) => c.member_id === m.id).length
            return (
              <div
                key={m.id}
                className="sc-row hover"
                style={{ ...stagger(i), gridTemplateColumns: 'auto minmax(0,1fr) auto auto' }}
                role="button"
                tabIndex={0}
                onClick={() => setOpenId(m.id)}
                onKeyDown={(e) => e.key === 'Enter' && setOpenId(m.id)}
              >
                <Avatar name={m.name} />
                <div style={{ minWidth: 0 }}>
                  <p style={{ fontWeight: 550 }}>{m.name}</p>
                  <p className="sc-muted" style={{ fontSize: 12 }}>
                    {conflicts ? `${conflicts} conflict${conflicts === 1 ? '' : 's'}` : 'No conflicts'}
                  </p>
                </div>
                <span className="sc-muted sc-num" style={{ fontSize: 13 }}>{done} of {assigned} scored</span>
                <Ring value={done} max={assigned} size={24} done={assigned > 0 && done >= assigned} />
              </div>
            )
          })}
        </div>
      )}

      <MemberSheet member={open} onClose={() => setOpenId(null)} />
    </div>
  )
}

function MemberSheet({ member, onClose }: { member: RcMember | null; onClose: () => void }) {
  const { rc, act, busy } = useShowcase()
  const [last, setLast] = useState<RcMember | null>(null)
  const [query, setQuery] = useState('')
  if (member && member !== last) setLast(member)
  const m = member ?? last
  if (!m) return null

  const conflicted = new Set(rc.conflicts.filter((c) => c.member_id === m.id).map((c) => c.application_id))
  const assigned = rc.assignments
    .filter((a) => a.member_id === m.id)
    .map((a) => {
      const app = rc.applications.find((x) => x.id === a.application_id)
      const review = rc.reviews.find((r) => r.member_id === m.id && r.application_id === a.application_id)
      return app ? { app, rating: review?.rating ?? null } : null
    })
    .filter((x): x is NonNullable<typeof x> => x !== null)
  const q = query.trim().toLowerCase()
  const apps = rc.applications.filter((a) => !q || `${a.first_name} ${a.last_name} ${a.code}`.toLowerCase().includes(q))

  return (
    <Sheet
      open={!!member}
      onClose={onClose}
      title={m.name}
      subtitle={`${assigned.length} assigned · ${conflicted.size} conflict${conflicted.size === 1 ? '' : 's'}`}
      footer={
        <ConfirmButton
          label="Remove reviewer"
          confirmLabel="Click again to remove"
          onConfirm={async () => {
            if (await act(() => removeMember(m.id), `${m.name} removed`)) onClose()
          }}
        />
      }
    >
      <div style={{ display: 'grid', gap: 28 }}>
        <section>
          <p className="sc-eyebrow" style={{ marginBottom: 8 }}>Assigned applicants</p>
          {assigned.length === 0 ? (
            <p className="sc-muted">Nothing assigned yet.</p>
          ) : (
            <div className="sc-divide">
              {assigned.map(({ app, rating }) => (
                <div key={app.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '8px 0' }}>
                  <span>
                    {app.first_name} {app.last_name} <span className="sc-faint sc-num" style={{ fontSize: 12 }}>{app.code}</span>
                  </span>
                  <span className="sc-num" style={{ color: rating != null ? 'var(--sc-text)' : 'var(--sc-faint)', fontWeight: rating != null ? 600 : 400 }}>
                    {rating ?? 'To do'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section>
          <p className="sc-eyebrow" style={{ marginBottom: 8 }}>Conflicts of interest</p>
          <SearchField value={query} onChange={setQuery} placeholder="Find an applicant" />
          <div style={{ marginTop: 10, maxHeight: 320, overflowY: 'auto' }} className="sc-divide">
            {apps.map((a) => (
              <label key={a.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 2px', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={conflicted.has(a.id)}
                  disabled={busy}
                  onChange={(e) => act(() => setConflict({ member_id: m.id, application_id: a.id }, e.target.checked))}
                  style={{ accentColor: 'var(--sc-accent)', width: 16, height: 16 }}
                />
                <span style={{ flex: 1 }}>{a.first_name} {a.last_name}</span>
                <span className="sc-faint sc-num" style={{ fontSize: 12 }}>{a.code}</span>
              </label>
            ))}
            {apps.length === 0 && <p className="sc-muted" style={{ padding: '8px 0' }}>No applicants found.</p>}
          </div>
        </section>
      </div>
    </Sheet>
  )
}
