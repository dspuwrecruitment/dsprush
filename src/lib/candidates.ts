import { supabase } from './supabase'
import { DEMO_CANDIDATES } from './demoData'
import { CANDIDATE_LISTS, type Candidate, type ViewList } from './types'

export function listLabel(listKey: ViewList): string {
  if (listKey === 'demo') return 'Test'
  return CANDIDATE_LISTS.find((l) => l.key === listKey)!.label
}

export async function fetchCandidates(listKey: ViewList): Promise<Candidate[]> {
  if (listKey === 'demo') return withRealPhotos(DEMO_CANDIDATES)
  const list = CANDIDATE_LISTS.find((l) => l.key === listKey)!
  const { data } = await supabase.from('candidates').select('*').eq(list.column, true).order('first_name')
  return data ?? []
}

// Borrows random photos from real candidates (read-only, fetched at runtime so
// nothing real is committed to this public repo). Falls back to the avatar.
async function withRealPhotos(fake: Candidate[]): Promise<Candidate[]> {
  const { data } = await supabase.from('candidates').select('photo_url').not('photo_url', 'is', null).limit(300)
  const photos = (data ?? []).map((r) => r.photo_url as string).filter(Boolean)
  if (photos.length === 0) return fake
  const pool = [...photos].sort(() => Math.random() - 0.5)
  return fake.map((c, i) => ({ ...c, photo_url: pool[i % pool.length] }))
}
