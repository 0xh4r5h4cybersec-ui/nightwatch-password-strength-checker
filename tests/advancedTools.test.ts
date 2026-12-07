import { expect, it, vi } from 'vitest'
import {
  generatePassphrase,
  generatePassword,
} from '../src/features/generator/generate'
import { checkPolicy } from '../src/features/policy/checkPolicy'
import { estimateAtRate } from '../src/features/strength/scenario'
import { streamDataset } from '../src/features/breach/localDataset'

it('generates random passwords and rejects invalid lengths', () => {
  expect(generatePassword(24)).toMatch(/^[A-Za-z0-9!#$%&*+\-=?@^_]{24}$/)
  expect(() => generatePassword(65)).toThrow()
  expect(() => generatePassword(16.5)).toThrow()
})

it('rejects the biased upper range when drawing random indices', () => {
  const random = vi.spyOn(crypto, 'getRandomValues')
  try {
    random
      .mockImplementationOnce((array) => {
        const buffer = array as Uint32Array
        buffer[0] = 0xffffffff
        return array
      })
      .mockImplementation((array) => {
        const buffer = array as Uint32Array
        buffer[0] = 0
        return array
      })
    expect(generatePassword(16)).toBe('A'.repeat(16))
    expect(random).toHaveBeenCalledTimes(17)
  } finally {
    random.mockRestore()
  }
})

it('uses the bundled word list and validates the word count', async () => {
  const generated = await generatePassphrase(6)
  const { dictionary } = await import('@zxcvbn-ts/language-common')
  const words = generated.split('-')
  expect(words).toHaveLength(6)
  expect(
    words.every((word) => dictionary['diceware-common'].includes(word)),
  ).toBe(true)
  await expect(generatePassphrase(3)).rejects.toThrow()
})

it('checks site policy using Unicode character categories', () => {
  expect(
    checkPolicy('Äβ١ 🌙', 5, [
      'uppercase',
      'lowercase',
      'digits',
      'symbols',
      'noWhitespace',
    ])?.map((rule) => rule.met),
  ).toEqual([true, true, true, true, true, false])
  expect(checkPolicy('', 12, [])).toBeNull()
  expect(checkPolicy('demo', 0, [])).toBeNull()
})

it('estimates time using the supplied guessing rate and handles invalid rates', () => {
  expect(estimateAtRate(60_000, 1000)).toBe('1 minute')
  expect(estimateAtRate(60_000, 100)).toBe('10 minutes')
  expect(estimateAtRate(1, 10)).toBe('Less than a second')
  expect(estimateAtRate(Infinity, 10)).toBe('1,000 centuries or longer')
  expect(estimateAtRate(100, 0)).toBeNull()
})

it('streams split lines with duplicates and reports progress', async () => {
  const hash = 'F'.repeat(40)
  const blob = new Blob([
    ' '.repeat(1000) + '\r\n'.repeat(32_000),
    `${hash}:4\r\n${hash}:9`,
  ])
  const reports: number[] = []
  expect(await streamDataset(blob, (percent) => reports.push(percent))).toEqual(
    new Map([[hash, 9]]),
  )
  expect(reports.at(-1)).toBe(100)
})

it('rejects invalid encoding and excessive line lengths', async () => {
  await expect(
    streamDataset(new Blob([new Uint8Array([0xff])]), () => {}),
  ).rejects.toThrow('UTF-8')
  await expect(
    streamDataset(new Blob(['A'.repeat(4097)]), () => {}),
  ).rejects.toThrow('line 1')
})
