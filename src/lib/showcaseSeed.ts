import {
  addApplications,
  addMembers,
  planAssignments,
  replaceAssignments,
  saveReviews,
  setConflict,
  type RcData,
  type RcPair,
} from './rcTest'
import { MOCK_RC_MEMBERS, buildMockApplications } from './rcMock'
import { submitInterviews, type InterviewInput } from './interviews'
import type { Candidate } from './types'

const clamp = (n: number) => Math.min(5, Math.max(1, Math.round(n)))

/** One-shot sample data for the showcase: applications, committee, assignments, scores and interviews. */
export async function seedSampleData(existing: RcData, candidates: Candidate[]): Promise<void> {
  const members = existing.members.length ? existing.members : await addMembers(MOCK_RC_MEMBERS)
  const apps = await addApplications(buildMockApplications(), existing.applications.map((a) => a.code))

  const conflicts: RcPair[] = []
  for (let i = 0; i < Math.min(members.length, 4); i++) {
    const pair = { member_id: members[i].id, application_id: apps[(i * 5 + 2) % apps.length].id }
    await setConflict(pair, true)
    conflicts.push(pair)
  }

  const plan = planAssignments({
    members,
    applications: [...existing.applications, ...apps],
    conflicts: [...existing.conflicts, ...conflicts],
    assignments: [],
    reviews: [],
  })
  await replaceAssignments([], plan.add)

  const level = new Map(apps.map((a) => [a.id, 2 + Math.random() * 3]))
  const reviews = plan.add
    .filter((a) => level.has(a.application_id) && Math.random() < 0.8)
    .map((a) => ({ ...a, rating: clamp(level.get(a.application_id)! + (Math.random() - 0.5) * 2), note: '' }))
  if (reviews.length) await saveReviews(reviews)

  const interviewers = MOCK_RC_MEMBERS
  const inputs: InterviewInput[] = []
  for (const c of candidates) {
    const base = 2 + Math.random() * 3
    const near = () => clamp(base + (Math.random() - 0.5) * 2)
    for (const type of ['personal', 'professional'] as const) {
      const n = Math.random() < 0.8 ? 3 : 1 + Math.floor(Math.random() * 2)
      for (let k = 0; k < n; k++) {
        inputs.push({
          candidate_key: c.id,
          interviewer: interviewers[Math.floor(Math.random() * interviewers.length)],
          interview_type: type,
          contribution: near(),
          collaboration: near(),
          answer_quality: near(),
          notes: Math.random() < 0.3 ? 'Thoughtful answers and good follow-up questions.' : '',
        })
      }
    }
  }
  await submitInterviews(inputs)
}
