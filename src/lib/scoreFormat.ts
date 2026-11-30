export const fmt = (v: number | null) => (v == null ? '—' : v.toFixed(2).replace(/\.?0+$/, ''))

// Soft red -> yellow -> green fill for a 1-5 score.
export function heat(v: number | null): string | undefined {
  if (v == null) return undefined
  const t = Math.min(1, Math.max(0, (v - 1) / 4))
  return `hsl(${Math.round(t * 120)} 60% 85%)`
}
