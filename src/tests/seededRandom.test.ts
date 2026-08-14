import { describe, it, expect } from 'vitest'
import { createPRNG } from '../lib/physics/seededRandom'

describe('createPRNG', () => {
  it('returns values in [0, 1)', () => {
    const rng = createPRNG(42)
    for (let i = 0; i < 100; i++) {
      const v = rng()
      expect(v).toBeGreaterThanOrEqual(0)
      expect(v).toBeLessThan(1)
    }
  })

  it('is deterministic: same seed produces same sequence', () => {
    const rng1 = createPRNG(12345)
    const rng2 = createPRNG(12345)
    for (let i = 0; i < 20; i++) {
      expect(rng1()).toBe(rng2())
    }
  })

  it('different seeds produce different sequences', () => {
    const rng1 = createPRNG(1)
    const rng2 = createPRNG(2)
    const seq1 = Array.from({ length: 10 }, () => rng1())
    const seq2 = Array.from({ length: 10 }, () => rng2())
    expect(seq1).not.toEqual(seq2)
  })
})
