import { supabase } from './supabase'
import { CANDIDATE_LISTS, type Candidate, type ViewList } from './types'

export function listLabel(listKey: ViewList): string {
  if (listKey === 'demo') return 'Test'
  return CANDIDATE_LISTS.find((l) => l.key === listKey)!.label
}

export async function fetchCandidates(listKey: ViewList): Promise<Candidate[]> {
  if (listKey === 'demo') return fetchRealCandidates()
  const list = CANDIDATE_LISTS.find((l) => l.key === listKey)!
  const { data } = await supabase.from('candidates').select('*').eq(list.column, true).order('first_name')
  return data ?? []
}

// The Test list shows the real rush candidates (info only, read-only). Anything
// written from the Test screens goes to the rctest_ tables, never to these.
async function fetchRealCandidates(): Promise<Candidate[]> {
  const rush = await supabase.from('candidates').select('*').eq('is_rush_candidate', true).order('first_name')
  if (rush.data?.length) return rush.data
  const all = await supabase.from('candidates').select('*').order('first_name')
  return all.data ?? []
}
