export const fmt = (v: number | null) => (v == null ? '—' : v.toFixed(2).replace(/\.?0+$/, ''))

/**
 * Red-to-green fill for a 1-5 score. The lightness comes from a theme variable
 * (--heat-l) so the same scale reads well in both light and dark mode.
 */
export function heat(v: number | null): string | undefined {
  if (v == null) return undefined
  const t = Math.min(1, Math.max(0, (v - 1) / 4))
  return `hsl(${Math.round(t * 120)} 52% var(--heat-l, 86%))`
}
