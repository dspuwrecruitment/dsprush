import { useState } from 'react'
import { useMemo } from 'react'
import { parseCsv } from '../../lib/csv'
import type { Candidate } from '../../lib/types'
import { buildMockApplications, MOCK_RC_MEMBERS } from '../../lib/rcMock'
import {
  addApplications,
  addMembers,
  planAssignments,
  REVIEWS_PER_APPLICATION,
  removeApplication,
  replaceAssignments,
  resetRcTestData,
  saveReviews,
  setAssignment,
  setApplicationLink,
  setConflict,
  matchApplications,
  type RcApplication,
  type RcApplicationInput,
  type RcData,
} from '../../lib/rcTest'

interface Props {
  data: RcData
  reload: () => Promise<void>
  candidates: Candidate[]
}

export function TestApplicationsTab({ data, reload, candidates }: Props) {
  const match = useMemo(() => matchApplications(candidates, data.applications), [candidates, data.applications])
  const matchedTo = useMemo(() => {
    const m = new Map<string, Candidate>()
    for (const c of candidates) {
      const a = match.byCandidate.get(c.id)
      if (a) m.set(a.id, c)
    }
    return m
  }, [candidates, match])
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [showImport, setShowImport] = useState(false)
  const [expanded, setExpanded] = useState<string | null>(null)
  const [query, setQuery] = useState('')

  async function run(fn: () => Promise<string | void>) {
    setBusy(true)
    setMessage('')
    try {
      const msg = await fn()
      if (msg) setMessage(msg)
      await reload()
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Something went wrong')
    }
    setBusy(false)
  }

  const codes = data.applications.map((a) => a.code)

  function loadMock() {
    return run(async () => {
      const members = data.members.length ? data.members : await addMembers(MOCK_RC_MEMBERS)
      const apps = await addApplications(buildMockApplications(), codes)
      // A few sample conflicts so the rule is visible.
      for (let i = 0; i < Math.min(members.length, 4); i++) {
        await setConflict({ member_id: members[i].id, application_id: apps[(i * 5 + 2) % apps.length].id }, true)
      }
      return `Loaded ${apps.length} mock applications and ${members.length} RC members.`
    })
  }

  function randomize() {
    return run(async () => {
      const { remove, add, short } = planAssignments(data)
      await replaceAssignments(remove, add)
      return short
        ? `Assigned. ${short} applicant(s) could not reach ${REVIEWS_PER_APPLICATION} reviewers (not enough eligible members).`
        : `Assigned ${REVIEWS_PER_APPLICATION} reviewers to every applicant. Existing reviewed assignments were kept.`
    })
  }

  function fillMockRatings() {
    return run(async () => {
      const have = new Set(data.reviews.map((r) => `${r.member_id}:${r.application_id}`))
      const rows = data.assignments
        .filter((a) => !have.has(`${a.member_id}:${a.application_id}`) && Math.random() < 0.7)
        .map((a) => ({
          ...a,
          rating: 1 + Math.floor(Math.random() * 5),
          note: Math.random() < 0.15 ? 'Revisit: strong essays, weak involvements.' : '',
        }))
      if (rows.length) await saveReviews(rows)
      return `Added ${rows.length} mock ratings.`
    })
  }

  const q = query.trim().toLowerCase()
  const rows = data.applications.filter(
    (a) => !q || `${a.first_name} ${a.last_name} ${a.code} ${a.major ?? ''}`.toLowerCase().includes(q),
  )

  return (
    <div>
      <div className="flex items-center justify-between gap-3 flex-wrap mb-4">
        <h2 className="text-lg font-semibold text-zinc-900">Applications ({data.applications.length})</h2>
        <div className="flex gap-2 flex-wrap">
          <Btn disabled={busy} onClick={() => setShowImport(true)} primary>Import sheet</Btn>
          <Btn disabled={busy || data.applications.length === 0 || data.members.length === 0} onClick={randomize}>Randomize assignments</Btn>
          <Btn disabled={busy} onClick={loadMock}>Load mock data</Btn>
          <Btn disabled={busy || data.assignments.length === 0} onClick={fillMockRatings}>Fill mock ratings</Btn>
          <Btn
            disabled={busy}
            danger
            onClick={() => confirm('Delete ALL test applications, RC members, assignments and ratings? (Real data is not touched.)') && run(async () => { await resetRcTestData(); return 'Test data cleared.' })}
          >
            Reset test data
          </Btn>
        </div>
      </div>

      {message && <p className="text-sm text-indigo-700 bg-indigo-50 border border-indigo-100 rounded-lg px-3 py-2 mb-4">{message}</p>}

      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search by name, code or major…"
        className="w-full max-w-sm rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm mb-4 outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600"
      />

      <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-zinc-200 text-left text-zinc-500">
              <th className="px-4 py-2.5 font-medium">Code</th>
              <th className="px-4 py-2.5 font-medium">Applicant (SVP only)</th>
              <th className="px-4 py-2.5 font-medium">Reviewers</th>
              <th className="px-4 py-2.5 font-medium">Scored</th>
              <th className="px-4 py-2.5" />
            </tr>
          </thead>
          <tbody>
            {rows.map((a) => (
              <AppRow
                key={a.id}
                app={a}
                data={data}
                busy={busy}
                candidates={candidates}
                matched={matchedTo.get(a.id) ?? null}
                open={expanded === a.id}
                onToggle={() => setExpanded(expanded === a.id ? null : a.id)}
                onChange={(fn) => run(fn)}
              />
            ))}
          </tbody>
        </table>
        {rows.length === 0 && (
          <p className="text-sm text-zinc-400 px-4 py-6">No applications yet. Import the sheet or load mock data.</p>
        )}
      </div>

      {showImport && (
        <ImportModal
          onClose={() => setShowImport(false)}
          onImport={(inputs) =>
            run(async () => {
              const added = await addApplications(inputs, codes)
              return `Imported ${added.length} applications.`
            }).then(() => setShowImport(false))
          }
        />
      )}
    </div>
  )
}

function AppRow({
  app,
  data,
  busy,
  candidates,
  matched,
  open,
  onToggle,
  onChange,
}: {
  app: RcApplication
  data: RcData
  busy: boolean
  candidates: Candidate[]
  matched: Candidate | null
  open: boolean
  onToggle: () => void
  onChange: (fn: () => Promise<string | void>) => void
}) {
  const assigned = data.assignments.filter((a) => a.application_id === app.id)
  const conflicted = new Set(data.conflicts.filter((c) => c.application_id === app.id).map((c) => c.member_id))
  const assignedIds = new Set(assigned.map((a) => a.member_id))
  const scored = data.reviews.filter((r) => r.application_id === app.id && r.rating != null).length
  const available = data.members.filter((m) => !assignedIds.has(m.id) && !conflicted.has(m.id))
  const nameOf = (id: string) => data.members.find((m) => m.id === id)?.name ?? '?'

  return (
    <>
      <tr className="border-b border-zinc-50 align-top">
        <td className="px-4 py-2 font-mono text-xs text-zinc-500">{app.code}</td>
        <td className="px-4 py-2">
          <p className="font-medium text-zinc-800">{app.first_name} {app.last_name}</p>
          <p className="text-xs text-zinc-400">
            {[app.major, app.grad_date, app.gpa && `GPA ${app.gpa}`, app.rushed_prior && `Rushed prior: ${app.rushed_prior}`]
              .filter(Boolean)
              .join(' · ')}
          </p>
          {app.email && <p className="text-xs text-zinc-400">{app.email}</p>}
          <select
            value={app.candidate_key ?? ''}
            disabled={busy}
            onChange={(e) => onChange(() => setApplicationLink(app.id, e.target.value || null))}
            className={`mt-1 max-w-[12rem] rounded border bg-white px-1.5 py-0.5 text-xs ${
              matched ? 'border-zinc-200 text-zinc-500' : 'border-amber-300 text-amber-700'
            }`}
          >
            <option value="">
              {app.candidate_key ? 'Auto-match (remove link)' : matched ? `Auto: ${matched.first_name} ${matched.last_name}` : 'No candidate linked'}
            </option>
            {candidates.map((c) => (
              <option key={c.id} value={c.id}>
                {app.candidate_key === c.id ? 'Linked: ' : ''}{c.first_name} {c.last_name}
              </option>
            ))}
          </select>
        </td>
        <td className="px-4 py-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {assigned.map((a) => (
              <span key={a.member_id} className="inline-flex items-center gap-1 rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs text-zinc-700">
                {nameOf(a.member_id)}
                <button
                  disabled={busy}
                  aria-label={`Unassign ${nameOf(a.member_id)}`}
                  onClick={() => onChange(() => setAssignment(a, false))}
                  className="text-zinc-400 hover:text-red-500"
                >
                  ✕
                </button>
              </span>
            ))}
            <select
              value=""
              disabled={busy || available.length === 0}
              onChange={(e) => e.target.value && onChange(() => setAssignment({ member_id: e.target.value, application_id: app.id }, true))}
              className="rounded border border-zinc-200 bg-white px-1.5 py-0.5 text-xs text-zinc-500"
            >
              <option value="">+ Add</option>
              {available.map((m) => (
                <option key={m.id} value={m.id}>{m.name}</option>
              ))}
            </select>
            {assigned.length !== REVIEWS_PER_APPLICATION && (
              <span className="text-xs text-amber-600">{assigned.length}/{REVIEWS_PER_APPLICATION}</span>
            )}
          </div>
        </td>
        <td className="px-4 py-2 text-zinc-600 whitespace-nowrap">{scored}/{assigned.length}</td>
        <td className="px-4 py-2 whitespace-nowrap">
          <button onClick={onToggle} className="text-indigo-600 font-medium text-xs mr-3">{open ? 'Hide' : 'View'}</button>
          <button
            onClick={() => confirm(`Delete application ${app.code}?`) && onChange(() => removeApplication(app.id))}
            className="text-red-500 text-xs"
          >
            Delete
          </button>
        </td>
      </tr>
      {open && (
        <tr className="border-b border-zinc-100 bg-zinc-50">
          <td colSpan={5} className="px-4 py-3">
            <ApplicationAnswers app={app} />
          </td>
        </tr>
      )}
    </>
  )
}

function ApplicationAnswers({ app }: { app: RcApplication }) {
  const items: [string, string | null][] = [
    ['Year in school', app.year_in_school],
    ['Intended graduation', app.grad_date],
    ['Relevant major', app.major],
    ['Involvements', app.involvements],
    ['Communities / groups', app.q_communities],
    ['Personal or professional goal', app.q_goal],
    ['Why DSP', app.q_why],
    ['GPA', app.gpa],
    ['Rushed prior?', app.rushed_prior],
  ]
  return (
    <dl className="grid gap-3 md:grid-cols-2 text-sm">
      {items.map(([label, value]) => (
        <div key={label}>
          <dt className="text-xs font-medium text-zinc-500">{label}</dt>
          <dd className="text-zinc-800 whitespace-pre-wrap">{value || '—'}</dd>
        </div>
      ))}
    </dl>
  )
}

// Header keyword -> field. First match wins, so order matters.
const COLUMN_RULES: [keyof RcApplicationInput | 'full_name', RegExp][] = [
  ['year_in_school', /year in school/i],
  ['grad_date', /graduate/i],
  ['major', /major/i],
  ['involvements', /involvement/i],
  ['q_communities', /communit/i],
  ['q_goal', /goal/i],
  ['q_why', /why do you want/i],
  ['gpa', /gpa/i],
  ['rushed_prior', /rushed/i],
  ['email', /e-?mail/i],
  ['first_name', /first/i],
  ['last_name', /last/i],
  ['full_name', /^name$|full name/i],
]

function mapRows(text: string): { inputs: RcApplicationInput[]; unmapped: string[] } {
  const delimiter = text.split('\n', 1)[0].includes('\t') ? '\t' : ','
  const [header, ...body] = parseCsv(text, delimiter)
  if (!header) return { inputs: [], unmapped: [] }
  const index = new Map<string, number>()
  const unmapped: string[] = []
  header.forEach((h, i) => {
    const rule = COLUMN_RULES.find(([key, re]) => !index.has(key) && re.test(h))
    if (rule) index.set(rule[0], i)
    else unmapped.push(h)
  })
  const get = (row: string[], key: string) => {
    const i = index.get(key)
    return i == null ? null : row[i]?.trim() || null
  }
  const inputs = body.map((row) => {
    const full = get(row, 'full_name')
    return {
      first_name: get(row, 'first_name') ?? full?.split(' ')[0] ?? '',
      last_name: get(row, 'last_name') ?? full?.split(' ').slice(1).join(' ') ?? '',
      email: get(row, 'email'),
      year_in_school: get(row, 'year_in_school'),
      grad_date: get(row, 'grad_date'),
      major: get(row, 'major'),
      involvements: get(row, 'involvements'),
      q_communities: get(row, 'q_communities'),
      q_goal: get(row, 'q_goal'),
      q_why: get(row, 'q_why'),
      gpa: get(row, 'gpa'),
      rushed_prior: get(row, 'rushed_prior'),
    }
  })
  return { inputs, unmapped }
}

function ImportModal({ onClose, onImport }: { onClose: () => void; onImport: (rows: RcApplicationInput[]) => void }) {
  const [text, setText] = useState('')
  const [fileName, setFileName] = useState('')
  const [dragging, setDragging] = useState(false)
  const { inputs, unmapped } = mapRows(text)

  async function readFile(file: File | undefined) {
    if (!file) return
    setFileName(file.name)
    setText(await file.text())
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="w-full max-w-lg bg-white rounded-xl border border-zinc-200 shadow-lg max-h-[90vh] overflow-y-auto p-5 flex flex-col gap-3">
        <h3 className="text-base font-semibold text-zinc-900">Import application sheet</h3>
        <p className="text-sm text-zinc-500">
          In Google Sheets: File → Download → Comma Separated Values (.csv), then choose the file here. Columns are
          matched by header text. Include name and email so you can pair applicants to candidates; RC members never
          see those two.
        </p>
        <label
          onDragOver={(e) => {
            e.preventDefault()
            setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault()
            setDragging(false)
            readFile(e.dataTransfer.files[0])
          }}
          className={`flex flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed px-4 py-8 text-center cursor-pointer ${
            dragging ? 'border-indigo-500 bg-indigo-50' : 'border-zinc-300 hover:bg-zinc-50'
          }`}
        >
          <span className="text-sm font-medium text-zinc-700">{fileName || 'Choose a CSV file, or drop it here'}</span>
          <span className="text-xs text-zinc-400">.csv, .tsv or .txt</span>
          <input
            type="file"
            accept=".csv,.tsv,.txt,text/csv,text/tab-separated-values,text/plain"
            className="hidden"
            onChange={(e) => readFile(e.target.files?.[0])}
          />
        </label>
        {text && (
          <p className="text-sm text-zinc-600">
            {inputs.length} application{inputs.length === 1 ? '' : 's'} found.
            {unmapped.length > 0 && <span className="text-amber-600"> Ignored columns: {unmapped.join(', ')}</span>}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <Btn onClick={onClose}>Cancel</Btn>
          <Btn primary disabled={inputs.length === 0} onClick={() => onImport(inputs)}>Import {inputs.length || ''}</Btn>
        </div>
      </div>
    </div>
  )
}

function Btn({
  children,
  onClick,
  disabled,
  primary,
  danger,
}: {
  children: React.ReactNode
  onClick: () => void
  disabled?: boolean
  primary?: boolean
  danger?: boolean
}) {
  const tone = primary
    ? 'bg-indigo-600 text-white hover:bg-indigo-700 border-transparent'
    : danger
      ? 'bg-white text-red-600 border-red-200 hover:bg-red-50'
      : 'bg-white text-zinc-700 border-zinc-300 hover:bg-zinc-50'
  return (
    <button onClick={onClick} disabled={disabled} className={`px-3.5 py-2 rounded-lg border text-sm font-medium disabled:opacity-50 ${tone}`}>
      {children}
    </button>
  )
}
