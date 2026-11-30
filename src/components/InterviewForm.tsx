import { useState } from 'react'
import { INTERVIEW_AREAS, INTERVIEW_TYPES, submitInterview, type InterviewType } from '../lib/interviews'
import type { Candidate } from '../lib/types'
import { CheckIcon } from './icons'

const NAME_KEY = 'dsprush_interviewer_name'

function savedName(): string {
  try {
    return localStorage.getItem(NAME_KEY) ?? ''
  } catch {
    return ''
  }
}

export function InterviewForm({ candidate, onClose }: { candidate: Candidate; onClose: () => void }) {
  const [name, setName] = useState(savedName)
  const [type, setType] = useState<InterviewType | null>(null)
  const [scores, setScores] = useState<Record<string, number>>({})
  const [notes, setNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')

  const complete = name.trim() && type && INTERVIEW_AREAS.every((a) => scores[a.key])

  async function submit() {
    if (!complete || !type) {
      setError('Add your name, pick the interview type and score all three areas.')
      return
    }
    setSubmitting(true)
    setError('')
    try {
      await submitInterview({
        candidate_key: candidate.id,
        interviewer: name.trim(),
        interview_type: type,
        contribution: scores.contribution,
        collaboration: scores.collaboration,
        answer_quality: scores.answer_quality,
        notes: notes.trim(),
      })
      try {
        localStorage.setItem(NAME_KEY, name.trim())
      } catch {
        // remembering the name is a convenience only
      }
      setDone(true)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong. Try again.')
    }
    setSubmitting(false)
  }

  if (done) {
    return (
      <div className="flex flex-col items-center gap-3 py-6 text-center">
        <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center ring-1 ring-emerald-200">
          <CheckIcon className="w-6 h-6" />
        </div>
        <h2 className="text-lg font-semibold text-zinc-900">Feedback submitted</h2>
        <p className="text-sm text-zinc-500">Thanks for interviewing {candidate.first_name}.</p>
        <button onClick={onClose} className="mt-2 w-full rounded-lg bg-zinc-900 py-2.5 text-white font-medium">
          Done
        </button>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <label className="text-sm font-medium text-zinc-700 mb-2 block">Your name</label>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="First and last name"
          className="w-full rounded-lg border border-zinc-300 px-3.5 py-2.5 text-base text-zinc-900 outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600"
        />
      </div>

      <div>
        <label className="text-sm font-medium text-zinc-700 mb-2 block">Which interview was this?</label>
        <div className="grid grid-cols-2 gap-2">
          {INTERVIEW_TYPES.map((t) => (
            <button
              key={t.value}
              onClick={() => setType(t.value)}
              className={`rounded-lg border py-2.5 text-sm font-medium ${
                type === t.value ? 'bg-indigo-600 border-indigo-600 text-white' : 'bg-white border-zinc-300 text-zinc-700'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {INTERVIEW_AREAS.map((area) => (
        <div key={area.key}>
          <label className="text-sm font-medium text-zinc-700 mb-2 block">{area.label}</label>
          <div className="grid grid-cols-5 gap-2">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                onClick={() => setScores((prev) => ({ ...prev, [area.key]: n }))}
                className={`h-11 rounded-lg border text-base font-bold ${
                  scores[area.key] === n ? 'bg-indigo-600 border-indigo-600 text-white' : 'bg-white border-zinc-300 text-zinc-700'
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        </div>
      ))}

      <div>
        <label className="text-sm font-medium text-zinc-700 mb-2 block">
          Notes <span className="font-normal text-zinc-400">(optional)</span>
        </label>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={4}
          placeholder="Reasoning, standout moments…"
          className="w-full rounded-lg border border-zinc-300 px-3.5 py-2.5 text-base text-zinc-900 outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600 resize-none"
        />
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="flex gap-2">
        <button onClick={onClose} className="flex-1 rounded-lg border border-zinc-300 py-3 text-sm font-medium text-zinc-700">
          Cancel
        </button>
        <button
          onClick={submit}
          disabled={submitting}
          className="flex-1 rounded-lg bg-indigo-600 py-3 text-white font-medium hover:bg-indigo-700 disabled:opacity-60"
        >
          {submitting ? 'Submitting…' : 'Submit'}
        </button>
      </div>
    </div>
  )
}
