import { classStanding } from './classStanding'
import type { RcApplicationInput } from './rcTest'
import type { Candidate } from './types'

/**
 * One application per real candidate, filled with the info we actually have
 * (name, email, major, grad date). Essays, GPA and the rest stay empty until a
 * real application sheet is imported; nothing is invented.
 */
export function applicationsFromCandidates(candidates: Candidate[]): RcApplicationInput[] {
  return candidates.map((c) => ({
    first_name: c.first_name,
    last_name: c.last_name,
    email: c.email,
    year_in_school: classStanding(c.grad_year),
    grad_date: [c.grad_quarter, c.grad_year].filter(Boolean).join(' ') || null,
    major: c.major,
    involvements: null,
    q_communities: null,
    q_goal: null,
    q_why: null,
    gpa: null,
    rushed_prior: null,
  }))
}
