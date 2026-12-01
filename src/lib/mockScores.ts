import { loadInterviews, submitInterviews, type InterviewInput } from './interviews'
import { addMember, planAssignments, replaceAssignments, saveReviews, REVIEWS_PER_APPLICATION, type RcData } from './rcTest'
import type { Candidate } from './types'

const clamp = (n: number) => Math.min(5, Math.max(1, Math.round(n)))

/**
 * Test-only: fill in random scores for everyone. Existing real scores and
 * interviews are never overwritten, only the gaps are filled.
 */
export async function mockAllScores(rc: RcData, candidates: Candidate[]): Promise<string> {
  let appScores = 0
  let addedMembers = 0
  if (rc.applications.length && !rc.members.length) {
    // Mock data needs reviewers; create a few test committee members.
    const made = []
    for (const n of ['Mock Reviewer 1', 'Mock Reviewer 2', 'Mock Reviewer 3', 'Mock Reviewer 4', 'Mock Reviewer 5', 'Mock Reviewer 6']) made.push(await addMember(n))
    rc = { ...rc, members: made }
    addedMembers = made.length
  }
  if (rc.applications.length && rc.members.length) {
    // Plan as if every current assignment is locked in, so we only add missing reviewers.
    const plan = planAssignments({ ...rc, reviews: rc.assignments.map((a) => ({ ...a, rating: null, note: '' })) })
    await replaceAssignments([], plan.add)

    const have = new Set(rc.reviews.filter((r) => r.rating != null).map((r) => `${r.member_id}:${r.application_id}`))
    const level = new Map(rc.applications.map((a) => [a.id, 2 + Math.random() * 3]))
    const rows = [...rc.assignments, ...plan.add]
      .filter((a) => !have.has(`${a.member_id}:${a.application_id}`))
      .map((a) => ({ ...a, rating: clamp((level.get(a.application_id) ?? 3) + (Math.random() - 0.5) * 2), note: '' }))
    if (rows.length) await saveReviews(rows)
    appScores = rows.length
  }

  const existing = await loadInterviews()
  const names = rc.members.length ? rc.members.map((m) => m.name) : ['Interviewer A', 'Interviewer B', 'Interviewer C']
  const inputs: InterviewInput[] = []
  for (const c of candidates) {
    const base = 2 + Math.random() * 3
    const near = () => clamp(base + (Math.random() - 0.5) * 2)
    for (const type of ['personal', 'professional'] as const) {
      const have = existing.filter((i) => i.candidate_key === c.id && i.interview_type === type).length
      for (let k = have; k < REVIEWS_PER_APPLICATION; k++) {
        inputs.push({
          candidate_key: c.id,
          interviewer: names[Math.floor(Math.random() * names.length)],
          interview_type: type,
          contribution: near(),
          collaboration: near(),
          answer_quality: near(),
          notes: '',
        })
      }
    }
  }
  if (inputs.length) await submitInterviews(inputs)

  const skipped = !rc.applications.length ? ' No applications loaded yet; import or load candidates first.' : addedMembers ? ` Created ${addedMembers} mock reviewers.` : ''
  return `Added ${appScores} application scores and ${inputs.length} interviews.${skipped}`
}
