import { ZxcvbnFactory } from '@zxcvbn-ts/core'
import * as common from '@zxcvbn-ts/language-common'
import * as english from '@zxcvbn-ts/language-en'
import { MAX_PASSWORD_LENGTH } from './limits'

const estimator = new ZxcvbnFactory({
  dictionary: { ...common.dictionary, ...english.dictionary },
  graphs: common.adjacencyGraphs,
  translations: english.translations,
  maxLength: MAX_PASSWORD_LENGTH,
})

import type { Pattern } from './patterns'

export function analyzeStrength(password: string) {
  if (!password.length || password.length > MAX_PASSWORD_LENGTH)
    throw new Error('Invalid password length.')
  const result = estimator.check(password)
  const matches = new Set<Pattern>()
  let commonPassword = false
  for (const match of result.sequence) {
    switch (match.pattern) {
      case 'dictionary':
        matches.add('dictionary')
        if (match.l33t) matches.add('substitution')
        if (
          match.dictionaryName === 'passwords-common' &&
          Array.from(match.token).length >= 4
        )
          commonPassword = true
        break
      case 'repeat':
      case 'sequence':
      case 'spatial':
      case 'date':
        matches.add(match.pattern)
        break
      case 'regex':
        matches.add('date')
        break
    }
  }
  const times = result.crackTimes
  // Estimator sequence entries contain portions of the password. Only project aggregate metadata.
  return {
    score: result.score,
    guesses: result.guesses,
    length: Array.from(password).length,
    characterTypes: [/\p{Ll}/u, /\p{Lu}/u, /\p{N}/u, /[^\p{L}\p{N}]/u].filter(
      (type) => type.test(password),
    ).length,
    commonPassword,
    patterns: [...matches],
    warning: result.feedback.warning,
    feedback: result.feedback.suggestions,
    times: [
      times.onlineThrottlingXPerHour.display,
      times.onlineNoThrottlingXPerSecond.display,
      times.offlineSlowHashingXPerSecond.display,
      times.offlineFastHashingXPerSecond.display,
    ],
  }
}
export type Analysis = ReturnType<typeof analyzeStrength>
