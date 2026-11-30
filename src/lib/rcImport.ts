import { parseCsv } from './csv'
import type { RcApplicationInput } from './rcTest'

// Header keyword -> field. First match wins, so order matters.
const COLUMN_RULES: [keyof RcApplicationInput | 'full_name', RegExp][] = [
  ['code', /^app(lication)?\s*id$/i],
  ['year_in_school', /year in school/i],
  ['grad_date', /graduate/i],
  ['major', /major/i],
  ['gpa', /gpa/i],
  ['involvements', /involvement/i],
  ['q_communities', /communit/i],
  ['q_goal', /\bgoal\b/i],
  ['q_why', /why do you want/i],
  ['rushed_prior', /applied to dsp before|rushed/i],
  // Full-name headers must win over the first/last rules below.
  ['full_name', /first and last name|full name|^name$/i],
  ['first_name', /^first/i],
  ['last_name', /^last/i],
  // The sheet has several email columns; the first one wins.
  ['email', /e-?mail/i],
]

export function mapRows(text: string): { inputs: RcApplicationInput[]; unmapped: string[] } {
  const delimiter = text.split('\n', 1)[0].includes('\t') ? '\t' : ','
  const [header, ...body] = parseCsv(text, delimiter)
  if (!header) return { inputs: [], unmapped: [] }
  const index = new Map<string, number>()
  const unmapped: string[] = []
  header.forEach((h, i) => {
    const rule = COLUMN_RULES.find(([key, re]) => !index.has(key) && re.test(h))
    if (rule) index.set(rule[0], i)
    else unmapped.push(h.split('\n')[0].trim().slice(0, 48))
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
      code: get(row, 'code'),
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
