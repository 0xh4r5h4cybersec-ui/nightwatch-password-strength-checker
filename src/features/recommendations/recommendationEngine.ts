import type { Analysis } from '../strength/strengthAnalyzer'
import { patterns } from '../strength/patterns'
import type { BreachResult } from '../breach/localDataset'

export function recommend(
  analysis: Analysis,
  ...breaches: (BreachResult | undefined)[]
) {
  const tips = new Set<string>()
  const exposed = breaches.some((breach) => breach?.status === 'exposed')
  if (exposed) {
    tips.add(
      'Do not use this password. Replace it anywhere you already use it with a new, unique password.',
    )
  }
  if (analysis.length < 15)
    tips.add('Increase the length. Consider a longer, unique passphrase.')
  if (analysis.commonPassword)
    tips.add(
      'Choose a unique password without widely used words or predictable variations.',
    )
  for (const pattern of analysis.patterns) tips.add(patterns[pattern][2])
  for (const suggestion of analysis.feedback) tips.add(suggestion)
  if (analysis.score >= 3 && !exposed)
    tips.add(
      'This password has stronger estimated resistance to guessing. Use it for only one account.',
    )
  tips.add(
    'Use a password manager to generate and keep a unique password for each account.',
  )
  return [...tips]
}
