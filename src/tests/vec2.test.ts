import { describe, it, expect } from 'vitest'
import { vec2 } from '../lib/physics/vec2'

describe('vec2', () => {
  it('adds two vectors', () => {
    expect(vec2.add({ x: 1, y: 2 }, { x: 3, y: 4 })).toEqual({ x: 4, y: 6 })
  })

  it('subtracts two vectors', () => {
    expect(vec2.sub({ x: 5, y: 3 }, { x: 2, y: 1 })).toEqual({ x: 3, y: 2 })
  })

  it('scales a vector', () => {
    expect(vec2.scale({ x: 2, y: 3 }, 2)).toEqual({ x: 4, y: 6 })
  })

  it('computes dot product', () => {
    expect(vec2.dot({ x: 1, y: 0 }, { x: 0, y: 1 })).toBe(0)
    expect(vec2.dot({ x: 2, y: 3 }, { x: 4, y: 5 })).toBe(23)
  })

  it('computes length', () => {
    expect(vec2.len({ x: 3, y: 4 })).toBeCloseTo(5)
  })

  it('normalizes a vector', () => {
    const n = vec2.norm({ x: 3, y: 4 })
    expect(vec2.len(n)).toBeCloseTo(1)
  })

  it('reflects a vector off a surface normal', () => {
    // ball moving right hitting a left-facing wall
    const vel = { x: 1, y: 0 }
    const normal = { x: -1, y: 0 }
    const r = vec2.reflect(vel, normal)
    expect(r.x).toBeCloseTo(-1)
    expect(r.y).toBeCloseTo(0)
  })

  it('computes distance between two points', () => {
    expect(vec2.dist({ x: 0, y: 0 }, { x: 3, y: 4 })).toBeCloseTo(5)
  })
})
