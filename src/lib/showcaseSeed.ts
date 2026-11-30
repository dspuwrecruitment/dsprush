import { applicationsFromCandidates } from './rcMock'
import { addApplications, matchApplications, type RcData } from './rcTest'
import type { Candidate } from './types'

/** Create an application for each real candidate that doesn't have one yet. No scores, reviewers or interviews. */
export async function seedApplicationsFromCandidates(existing: RcData, candidates: Candidate[]): Promise<number> {
  const have = matchApplications(candidates, existing.applications).byCandidate
  const fresh = candidates.filter((c) => !have.has(c.id))
  if (fresh.length === 0) return 0
  const added = await addApplications(applicationsFromCandidates(fresh), existing.applications.map((a) => a.code))
  return added.length
}
