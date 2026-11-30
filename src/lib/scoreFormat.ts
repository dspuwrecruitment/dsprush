export const fmt = (v: number | null) => (v == null ? '—' : v.toFixed(2).replace(/\.?0+$/, ''))

// The recruitment design keeps scores plain (no red/green fills), so there is
// nothing to colour. Kept so callers don't need to change.
export function heat(_v: number | null): string | undefined {
  return undefined
}
