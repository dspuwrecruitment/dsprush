import { supabase } from './supabase'

// Interview feedback for the Test candidates. TEST table only
// (rctest_interviews, see supabase/migrations/0006_interviews_test.sql).

export type InterviewType = 'personal' | 'professional'

export const INTERVIEW_TYPES: { value: InterviewType; label: string }[] = [
  { value: 'personal', label: 'Personal' },
  { value: 'professional', label: 'Professional' },
]

// The three areas every interview is graded on, each 1-5.
export const INTERVIEW_AREAS = [
  { key: 'contribution', label: 'Contribution' },
  { key: 'collaboration', label: 'Collaboration' },
  { key: 'answer_quality', label: 'Answer Quality' },
] as const

export interface Interview {
  id: string
  candidate_key: string
  interviewer: string
  interview_type: InterviewType
  contribution: number
  collaboration: number
  answer_quality: number
  notes: string
  created_at: string
}

export type InterviewInput = Omit<Interview, 'id' | 'created_at'>

function fail(error: { message: string; code?: string } | null, what: string): void {
  if (!error) return
  const missing = error.code === '42P01' || error.code === 'PGRST205' || /rctest_interviews/.test(error.message)
  throw new Error(
    missing
      ? 'The rctest_interviews table does not exist yet. Run supabase/migrations/0006_interviews_test.sql in the Supabase SQL editor.'
      : `${what}: ${error.message}`,
  )
}

export async function loadInterviews(): Promise<Interview[]> {
  const { data, error } = await supabase.from('rctest_interviews').select('*').order('created_at')
  fail(error, 'Load interviews failed')
  return (data ?? []) as Interview[]
}

export async function submitInterview(input: InterviewInput): Promise<void> {
  const { error } = await supabase.from('rctest_interviews').insert(input)
  fail(error, 'Submit failed')
}

export async function submitInterviews(inputs: InterviewInput[]): Promise<void> {
  const { error } = await supabase.from('rctest_interviews').insert(inputs)
  fail(error, 'Submit failed')
}

export async function deleteInterview(id: string): Promise<void> {
  const { error } = await supabase.from('rctest_interviews').delete().eq('id', id)
  fail(error, 'Delete failed')
}

export async function clearInterviews(): Promise<void> {
  const { error } = await supabase.from('rctest_interviews').delete().not('id', 'is', null)
  fail(error, 'Clear failed')
}

export interface InterviewSummary {
  count: number
  personalCount: number
  professionalCount: number
  contribution: number | null
  collaboration: number | null
  answerQuality: number | null
  personal: number | null
  professional: number | null
  overall: number | null
}

const mean = (xs: number[]) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null)
const scoreOf = (i: Interview) => (i.contribution + i.collaboration + i.answer_quality) / 3

/**
 * Every figure is weighted by how many interviews were actually submitted:
 * each area is the mean across all submissions, Personal/Professional are the
 * mean score within that interview type, and overall is the mean of every
 * submission.
 */
export function summarizeInterviews(list: Interview[]): InterviewSummary {
  const personal = list.filter((i) => i.interview_type === 'personal')
  const professional = list.filter((i) => i.interview_type === 'professional')
  return {
    count: list.length,
    personalCount: personal.length,
    professionalCount: professional.length,
    contribution: mean(list.map((i) => i.contribution)),
    collaboration: mean(list.map((i) => i.collaboration)),
    answerQuality: mean(list.map((i) => i.answer_quality)),
    personal: mean(personal.map(scoreOf)),
    professional: mean(professional.map(scoreOf)),
    overall: mean(list.map(scoreOf)),
  }
}
