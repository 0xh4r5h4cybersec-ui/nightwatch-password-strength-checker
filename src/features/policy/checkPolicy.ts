export const policyRules = {
  uppercase: {
    label: 'Require uppercase',
    test: (password: string) => /\p{Lu}/u.test(password),
  },
  lowercase: {
    label: 'Require lowercase',
    test: (password: string) => /\p{Ll}/u.test(password),
  },
  digits: {
    label: 'Require a digit',
    test: (password: string) => /\p{Nd}/u.test(password),
  },
  symbols: {
    label: 'Require punctuation or a symbol',
    test: (password: string) => /[\p{P}\p{S}]/u.test(password),
  },
  noWhitespace: {
    label: 'Disallow whitespace',
    test: (password: string) => !/\s/u.test(password),
  },
}

export type PolicyRule = keyof typeof policyRules

export function checkPolicy(
  password: string,
  minimum: number,
  required: readonly PolicyRule[],
) {
  if (!password || !Number.isInteger(minimum) || minimum < 1 || minimum > 256)
    return null
  return [
    {
      label: `At least ${minimum} Unicode code points`,
      met: Array.from(password).length >= minimum,
    },
    ...required.map((rule) => ({
      label: policyRules[rule].label,
      met: policyRules[rule].test(password),
    })),
  ]
}
