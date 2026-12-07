import { expect, it } from 'vitest'
import { sha1 } from '../src/features/breach/hashUtils'

it.each([
  ['', 'DA39A3EE5E6B4B0D3255BFEF95601890AFD80709'],
  ['abc', 'A9993E364706816ABA3E25717850C26C9CD0D89D'],
  [
    'The quick brown fox jumps over the lazy dog',
    '2FD4E1C67A2D28FCED849EE1BB76E7391B93EB12',
  ],
])('matches the SHA-1 test vector for %j', async (fixture, hash) => {
  expect(await sha1(fixture)).toBe(hash)
})
