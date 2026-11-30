import { supabase } from './supabase'

// Data layer for the Recruitment Committee review flow. TEST tables only
// (rctest_*, see supabase/migrations/0005_rc_test.sql) — never the real ones.

export interface RcMember {
  id: string
  name: string
}

export interface RcApplication {
  id: string
  code: string
  first_name: string
  last_name: string
  email: string | null
  year_in_school: string | null
  grad_date: string | null
  major: string | null
  involvements: string | null
  q_communities: string | null
  q_goal: string | null
  q_why: string | null
  gpa: string | null
  rushed_prior: string | null
  /** Manual link to a Test candidate id; null = auto-match by email, then name. */
  candidate_key: string | null
}

/** `code` is optional: when the sheet has an APP ID we keep it, otherwise one is generated. */
export type RcApplicationInput = Omit<RcApplication, 'id' | 'code' | 'candidate_key'> & { code?: string | null }

export interface RcPair {
  member_id: string
  application_id: string
}

export interface RcReview extends RcPair {
  rating: number | null
  note: string
}

export interface RcData {
  members: RcMember[]
  applications: RcApplication[]
  conflicts: RcPair[]
  assignments: RcPair[]
  reviews: RcReview[]
}

export const REVIEWS_PER_APPLICATION = 3

export const EMPTY_RC_DATA: RcData = { members: [], applications: [], conflicts: [], assignments: [], reviews: [] }

// What RC members are allowed to fetch: no name, no email.
export const ANON_APPLICATION_COLUMNS =
  'id, code, year_in_school, grad_date, major, gpa, rushed_prior, involvements, q_communities, q_goal, q_why'

function fail(error: { message: string; code?: string } | null, what: string): void {
  if (!error) return
  const missing = error.code === '42P01' || error.code === 'PGRST205' || /rctest_/.test(error.message)
  throw new Error(
    missing
      ? 'The rctest_ tables do not exist yet. Run supabase/migrations/0005_rc_test.sql in the Supabase SQL editor.'
      : `${what}: ${error.message}`,
  )
}

export async function loadRcData(): Promise<RcData> {
  const [m, a, c, s, r] = await Promise.all([
    supabase.from('rctest_members').select('id, name').order('name'),
    supabase.from('rctest_applications').select('*').order('code'),
    supabase.from('rctest_conflicts').select('member_id, application_id'),
    supabase.from('rctest_assignments').select('member_id, application_id'),
    supabase.from('rctest_reviews').select('member_id, application_id, rating, note'),
  ])
  fail(m.error ?? a.error ?? c.error ?? s.error ?? r.error, 'Load failed')
  return {
    members: m.data ?? [],
    applications: a.data ?? [],
    conflicts: c.data ?? [],
    assignments: s.data ?? [],
    reviews: r.data ?? [],
  }
}

// ---------- SVP mutations ----------

export async function addMember(name: string): Promise<RcMember> {
  const { data, error } = await supabase.from('rctest_members').insert({ name }).select('id, name').single()
  fail(error, 'Add member failed')
  return data as RcMember
}

export async function addMembers(names: string[]): Promise<RcMember[]> {
  const { data, error } = await supabase
    .from('rctest_members')
    .insert(names.map((name) => ({ name })))
    .select('id, name')
  fail(error, 'Add members failed')
  return data ?? []
}

export async function removeMember(id: string): Promise<void> {
  const { error } = await supabase.from('rctest_members').delete().eq('id', id)
  fail(error, 'Remove member failed')
}

function randomCode(taken: Set<string>): string {
  for (;;) {
    const code = `A-${Math.floor(1000 + Math.random() * 9000)}`
    if (!taken.has(code)) {
      taken.add(code)
      return code
    }
  }
}

export async function addApplications(
  inputs: RcApplicationInput[],
  existingCodes: string[],
): Promise<RcApplication[]> {
  const taken = new Set(existingCodes)
  const rows = inputs.map((i) => {
    const wanted = i.code?.trim()
    if (wanted && !taken.has(wanted)) {
      taken.add(wanted)
      return { ...i, code: wanted }
    }
    return { ...i, code: randomCode(taken) }
  })
  const { data, error } = await supabase.from('rctest_applications').insert(rows).select('*')
  fail(error, 'Add applications failed')
  return data ?? []
}

export async function removeApplication(id: string): Promise<void> {
  const { error } = await supabase.from('rctest_applications').delete().eq('id', id)
  fail(error, 'Remove application failed')
}

export async function setApplicationLink(applicationId: string, candidateKey: string | null): Promise<void> {
  const { error } = await supabase.from('rctest_applications').update({ candidate_key: candidateKey }).eq('id', applicationId)
  fail(error, 'Link failed')
}

export async function setConflict(pair: RcPair, on: boolean): Promise<void> {
  const q = on
    ? supabase.from('rctest_conflicts').upsert(pair)
    : supabase.from('rctest_conflicts').delete().eq('member_id', pair.member_id).eq('application_id', pair.application_id)
  const { error } = await q
  fail(error, 'Conflict update failed')
}

export async function setAssignment(pair: RcPair, on: boolean): Promise<void> {
  const q = on
    ? supabase.from('rctest_assignments').upsert(pair)
    : supabase.from('rctest_assignments').delete().eq('member_id', pair.member_id).eq('application_id', pair.application_id)
  const { error } = await q
  fail(error, 'Assignment update failed')
}

export async function replaceAssignments(remove: RcPair[], add: RcPair[]): Promise<void> {
  for (const p of remove) await setAssignment(p, false)
  if (add.length > 0) {
    const { error } = await supabase.from('rctest_assignments').upsert(add)
    fail(error, 'Assignment update failed')
  }
}

export async function saveReviews(rows: RcReview[]): Promise<void> {
  const { error } = await supabase
    .from('rctest_reviews')
    .upsert(rows.map((r) => ({ ...r, updated_at: new Date().toISOString() })))
  fail(error, 'Save review failed')
}

export async function resetRcTestData(): Promise<void> {
  // Cascades clear conflicts, assignments and reviews.
  for (const table of ['rctest_applications', 'rctest_members'] as const) {
    const { error } = await supabase.from(table).delete().not('id', 'is', null)
    fail(error, 'Reset failed')
  }
}

// ---------- Pure helpers ----------

const pairKey = (p: RcPair) => `${p.member_id}:${p.application_id}`

/**
 * Fill every application up to REVIEWS_PER_APPLICATION reviewers, never using a
 * conflicted member and always picking the least-loaded eligible member so the
 * workload stays even. Assignments that already have a review are kept.
 */
export function planAssignments(data: RcData): { remove: RcPair[]; add: RcPair[]; short: number } {
  const reviewed = new Set(data.reviews.map(pairKey))
  const conflicts = new Set(data.conflicts.map(pairKey))
  const keep = data.assignments.filter((a) => reviewed.has(pairKey(a)))
  const remove = data.assignments.filter((a) => !reviewed.has(pairKey(a)))

  const load = new Map(data.members.map((m) => [m.id, 0]))
  const byApp = new Map<string, Set<string>>()
  for (const a of keep) {
    load.set(a.member_id, (load.get(a.member_id) ?? 0) + 1)
    if (!byApp.has(a.application_id)) byApp.set(a.application_id, new Set())
    byApp.get(a.application_id)!.add(a.member_id)
  }

  const add: RcPair[] = []
  let short = 0
  const apps = [...data.applications].sort(() => Math.random() - 0.5)
  for (const app of apps) {
    const have = byApp.get(app.id) ?? new Set<string>()
    while (have.size < REVIEWS_PER_APPLICATION) {
      const eligible = data.members
        .filter((m) => !have.has(m.id) && !conflicts.has(`${m.id}:${app.id}`))
        .sort((a, b) => (load.get(a.id)! - load.get(b.id)!) || Math.random() - 0.5)
      const pick = eligible[0]
      if (!pick) {
        short++
        break
      }
      have.add(pick.id)
      load.set(pick.id, load.get(pick.id)! + 1)
      add.push({ member_id: pick.id, application_id: app.id })
    }
  }
  return { remove, add, short }
}

export interface RankingRow {
  application: RcApplication
  scores: { memberName: string; rating: number }[]
  average: number | null
  assigned: number
}

/** Plain average of the ratings received, best first. Unscored applicants go last. */
export function buildRankings(data: RcData): RankingRow[] {
  const memberName = new Map(data.members.map((m) => [m.id, m.name]))
  const rows: RankingRow[] = data.applications.map((application) => {
    const scores = data.reviews
      .filter((r) => r.application_id === application.id && r.rating != null)
      .map((r) => ({ memberName: memberName.get(r.member_id) ?? 'Unknown', rating: r.rating as number }))
    const average = scores.length ? scores.reduce((s, x) => s + x.rating, 0) / scores.length : null
    return {
      application,
      scores,
      average,
      assigned: data.assignments.filter((a) => a.application_id === application.id).length,
    }
  })
  return rows.sort(
    (a, b) =>
      (b.average ?? -1) - (a.average ?? -1) ||
      b.scores.length - a.scores.length ||
      a.application.code.localeCompare(b.application.code),
  )
}

const normEmail = (e: string | null) => (e ?? '').trim().toLowerCase()
const normName = (first: string, last: string) =>
  `${first} ${last}`
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()

/**
 * Pair candidates with applications: manual links first, then email (most
 * reliable), then normalized full name. Each application is used at most once.
 */
export function matchApplications(
  candidates: { id: string; first_name: string; last_name: string; email: string | null }[],
  applications: RcApplication[],
): { byCandidate: Map<string, RcApplication>; unmatched: RcApplication[] } {
  const byCandidate = new Map<string, RcApplication>()
  const used = new Set<string>()

  const pass = (keyOf: (x: { first_name: string; last_name: string; email: string | null }) => string) => {
    const index = new Map<string, RcApplication>()
    for (const a of applications) {
      const k = keyOf(a)
      if (k && !used.has(a.id) && !index.has(k)) index.set(k, a)
    }
    for (const c of candidates) {
      if (byCandidate.has(c.id)) continue
      const hit = index.get(keyOf(c))
      if (hit && !used.has(hit.id)) {
        byCandidate.set(c.id, hit)
        used.add(hit.id)
      }
    }
  }

  for (const a of applications) {
    if (a.candidate_key && candidates.some((c) => c.id === a.candidate_key) && !byCandidate.has(a.candidate_key)) {
      byCandidate.set(a.candidate_key, a)
      used.add(a.id)
    }
  }
  pass((x) => normEmail(x.email))
  pass((x) => normName(x.first_name, x.last_name))
  return { byCandidate, unmatched: applications.filter((a) => !used.has(a.id)) }
}
