import { describe, expect, it } from 'vitest'
import { analyzeStrength } from '../src/features/strength/strengthAnalyzer'
import { recommend } from '../src/features/recommendations/recommendationEngine'

describe('password strength', () => {
  it('rejects empty input and oversized input', () => {
    expect(() => analyzeStrength('')).toThrow()
    expect(() => analyzeStrength('Z'.repeat(100_000))).toThrow()
  })
  it('scores very short passwords as very weak', () => {
    expect(analyzeStrength('a').score).toBe(0)
  })
  it('detects a bundled common password', () => {
    expect(analyzeStrength('password')).toMatchObject({
      score: 0,
      commonPassword: true,
    })
  })
  it.each([
    ['aaaaaaa', 'repeat'],
    ['abcdef', 'sequence'],
    ['elephant', 'dictionary'],
    ['p@ssword', 'substitution'],
  ])('finds the expected pattern for fixture %s', (password, pattern) => {
    expect(analyzeStrength(password).patterns).toContain(pattern)
  })
  it('gives a long passphrase strong estimated resistance', () => {
    expect(
      analyzeStrength('dahlia otter siphon raindrop').score,
    ).toBeGreaterThanOrEqual(3)
  })
  it('reports mixed character types as metadata and keeps the input out of results', () => {
    const fixture = 'Vx&9!7Q-3zM'
    const result = analyzeStrength(fixture)
    expect(result.characterTypes).toBe(4)
    expect(result.times).toHaveLength(4)
    expect(JSON.stringify(result)).not.toContain(fixture)
  })
  it('handles Unicode and reports code points', () => {
    expect(analyzeStrength('藍色水母🌙').length).toBe(5)
  })
  it('prioritizes known exposure over a high strength score', () => {
    const analysis = analyzeStrength('dahlia otter siphon raindrop')
    expect(recommend(analysis, { status: 'exposed', count: null })[0]).toMatch(
      /Replace it/,
    )
  })
})
