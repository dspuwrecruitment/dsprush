// Class standing from expected grad year. The academic year rolls over in
// August, so in Nov 2026 the current academic year ends in 2027.
export function classStanding(gradYear: number | null, now = new Date()): string | null {
  if (!gradYear) return null
  const yearEnd = now.getMonth() >= 7 ? now.getFullYear() + 1 : now.getFullYear()
  const yearsLeft = gradYear - yearEnd
  if (yearsLeft <= 0) return 'Senior'
  if (yearsLeft === 1) return 'Junior'
  if (yearsLeft === 2) return 'Sophomore'
  return 'Freshman'
}
