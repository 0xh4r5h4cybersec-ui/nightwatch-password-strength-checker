export const patterns = {
  dictionary: [
    'Dictionary match',
    'Guessers prioritize known words and phrases.',
    'Use several unrelated words or a generated password.',
  ],
  substitution: [
    'Predictable substitutions',
    'Guessing tools try common letter substitutions.',
    'Avoid relying on swaps such as letters for digits.',
  ],
  repeat: [
    'Repetition',
    'Repeated characters and blocks reduce the number of guesses needed.',
    'Replace repeated blocks with unrelated words or randomly generated characters.',
  ],
  sequence: [
    'Sequence',
    'Alphabetical and numeric runs follow a predictable order.',
    'Avoid ordered runs of letters or numbers.',
  ],
  spatial: [
    'Keyboard pattern',
    'Adjacent keys form recognizable paths.',
    'Avoid using paths across the keyboard.',
  ],
  date: [
    'Date or year',
    'Dates and recent years are common guesses.',
    'Avoid dates and years, especially ones linked to you.',
  ],
} as const
export type Pattern = keyof typeof patterns
