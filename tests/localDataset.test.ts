import { expect, it } from 'vitest'
import {
  lookupDataset,
  parseDataset,
} from '../src/features/breach/localDataset'

const fixture = 'ABCDEF0123456789'.repeat(3).slice(0, 40)
const second = 'F'.repeat(40)

it('normalizes hashes, accepts CRLF and keeps the highest duplicate count', () => {
  const entries = parseDataset(
    `\uFEFF${fixture.toLowerCase()}:7\r\n${fixture}:2\n${fixture}\n${second}\n`,
  )
  expect(entries.size).toBe(2)
  expect(lookupDataset(entries, fixture)).toEqual({
    status: 'exposed',
    count: 7,
  })
  expect(lookupDataset(entries, second)).toEqual({
    status: 'exposed',
    count: null,
  })
  expect(lookupDataset(entries, '0'.repeat(40))).toEqual({
    status: 'not-found',
  })
  expect(lookupDataset(entries, 'invalid').status).toBe('unavailable')
  expect(lookupDataset(new Map(), fixture).status).toBe('unavailable')
})
it.each([
  '',
  ' \n',
  'invalid',
  `${fixture}:0`,
  `${fixture}:-1`,
  `${fixture}:9007199254740992`,
  `${fixture}:1\ninvalid`,
])('rejects an invalid dataset %j', (source) => {
  expect(() => parseDataset(source)).toThrow()
})
