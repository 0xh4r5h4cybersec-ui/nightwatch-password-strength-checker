export function estimateAtRate(guesses: number, rate: number) {
  if (
    !Number.isFinite(rate) ||
    rate < 0.01 ||
    rate > 1e15 ||
    guesses < 1 ||
    Number.isNaN(guesses)
  )
    return null
  const seconds = guesses / rate
  if (seconds < 1) return 'Less than a second'
  const units = [
    ['century', 3_155_760_000],
    ['year', 31_557_600],
    ['month', 2_629_800],
    ['day', 86_400],
    ['hour', 3_600],
    ['minute', 60],
    ['second', 1],
  ] as const
  for (const [unit, size] of units) {
    if (seconds < size) continue
    const amount = Math.round(seconds / size)
    if (unit === 'century' && amount >= 1000) return '1,000 centuries or longer'
    return `${amount.toLocaleString()} ${amount === 1 ? unit : unit === 'century' ? 'centuries' : `${unit}s`}`
  }
  return null
}
