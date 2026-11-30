export const fmt = (v: number | null) => (v == null ? '—' : v.toFixed(2).replace(/\.?0+$/, ''))

// Piecewise-linear lookup so the colours step clearly between whole scores
// instead of fading evenly (an even fade makes the greens blend together).
function curve(points: [number, number][], v: number): number {
  if (v <= points[0][0]) return points[0][1]
  for (let i = 1; i < points.length; i++) {
    const [x1, y1] = points[i]
    if (v <= x1) {
      const [x0, y0] = points[i - 1]
      return y0 + ((v - x0) / (x1 - x0)) * (y1 - y0)
    }
  }
  return points[points.length - 1][1]
}

const HUE: [number, number][] = [[1, 0], [2, 22], [3, 48], [4, 90], [5, 140]]
// Lightness offset: strong scores sit deeper so 4 and 5 stay distinct. The
// theme flips the sign in dark mode (--heat-dir) so deeper still means "more".
const LIGHT: [number, number][] = [[1, -10], [2, -4], [3, 2], [4, -22], [5, -48]]

/** Red-to-green fill for a 1-5 score. Theme variables set base lightness, saturation and direction. */
export function heat(v: number | null): string | undefined {
  if (v == null) return undefined
  const x = Math.min(5, Math.max(1, v))
  const hue = Math.round(curve(HUE, x))
  const d = Math.round(curve(LIGHT, x))
  return `hsl(${hue} var(--heat-s, 70%) calc(var(--heat-l, 84%) + ${d}% * var(--heat-dir, 1)))`
}

/** Text colour for a score cell: white on the deepest greens so it stays readable. */
export function heatText(v: number | null): string | undefined {
  return v != null && v >= 4.6 ? '#ffffff' : undefined
}
