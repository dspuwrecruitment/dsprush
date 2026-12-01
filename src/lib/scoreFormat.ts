export const fmt = (v: number | null) => (v == null ? '—' : v.toFixed(2).replace(/\.?0+$/, ''))

/**
 * Three distinct colours for a 1-5 score (or an average):
 *   below 3     red
 *   3 up to 4   yellow
 *   4 and up    green
 * The actual shades come from theme variables so they read well in light and dark.
 */
export function heat(v: number | null): string | undefined {
  if (v == null) return undefined
  if (v < 3) return 'var(--heat-red)'
  if (v < 4) return 'var(--heat-yellow)'
  return 'var(--heat-green)'
}
