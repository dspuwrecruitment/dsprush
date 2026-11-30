import type { Sentiment } from './types'

// Fake submitters and comments for the Test SVP View. Session-only: edits to
// these live in React state and never touch Supabase.

export interface DemoSubmitter {
  id: string
  name: string
  active: boolean
}

export interface DemoComment {
  id: string
  candidateId: string
  submitterId: string
  sentiment: Sentiment
  text: string
  createdAt: string
}

export const DEMO_SUBMITTERS: DemoSubmitter[] = [
  'Alex Rivera',
  'Brianna Cole',
  'Chris Yamada',
  'Dana Whitfield',
  'Evan Pruitt',
  'Fiona Delgado',
  'Gabe Okafor',
  'Hailey Brandt',
].map((name, i) => ({ id: `demo-sub-${i + 1}`, name, active: i !== 7 }))

const SAMPLE: [Sentiment, string][] = [
  ['very_positive', 'Super easy to talk to, asked great questions about the chapter.'],
  ['slightly_positive', 'Quiet at first but warmed up. Seems genuinely interested in consulting.'],
  ['neutral', 'Pleasant conversation, did not stand out either way.'],
  ['very_positive', 'Knew a lot about us already and followed up after the event.'],
  ['slightly_negative', 'Seemed distracted and left early.'],
  ['slightly_positive', 'Good energy, would like to see them at more events.'],
  ['very_positive', 'Great fit, strong leadership background from high school.'],
  ['neutral', 'Only talked briefly, need more time to form an opinion.'],
]

// Deterministic so every page load shows the same sample set.
export function buildDemoComments(candidateIds: string[]): DemoComment[] {
  return Array.from({ length: 30 }, (_, i) => {
    const [sentiment, text] = SAMPLE[i % SAMPLE.length]
    return {
      id: `demo-com-${i + 1}`,
      candidateId: candidateIds[(i * 7) % candidateIds.length],
      submitterId: DEMO_SUBMITTERS[(i * 3) % DEMO_SUBMITTERS.length].id,
      sentiment,
      text,
      createdAt: new Date(Date.UTC(2026, 10, 1 + (i % 28), 18, i)).toISOString(),
    }
  })
}
