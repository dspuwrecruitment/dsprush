import { supabase } from './supabase'
import { DEMO_CANDIDATES } from './demoData'
import { CANDIDATE_LISTS, type Candidate, type ViewList } from './types'

export function listLabel(listKey: ViewList): string {
  if (listKey === 'demo') return 'Test'
  return CANDIDATE_LISTS.find((l) => l.key === listKey)!.label
}

export async function fetchCandidates(listKey: ViewList): Promise<Candidate[]> {
  if (listKey === 'demo') return DEMO_CANDIDATES
  const list = CANDIDATE_LISTS.find((l) => l.key === listKey)!
  const { data } = await supabase.from('candidates').select('*').eq(list.column, true).order('first_name')
  return data ?? []
}
