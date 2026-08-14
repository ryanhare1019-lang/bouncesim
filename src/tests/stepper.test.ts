import { describe, it, expect } from 'vitest'
import { stepPhysics } from '../lib/physics/stepper'
import type { SimState, Surface } from '../lib/physics/engine'

const arena: Surface = { type: 'circle', center: { x: 0, y: 0 }, radius: 200 }

function makeBall(x: number, y: number, vx: number, vy: number): SimState {
  return {
    balls: [{ id: 'b0', pos: { x, y }, vel: { x: vx, y: vy }, radius: 10, generation: 0 }],
    time: 0,
    done: false,
  }
}

describe('stepPhysics', () => {
  it('moves ball by velocity * dt', () => {
    const state = makeBall(0, 0, 100, 0)
    const { state: next } = stepPhysics(state, [arena], 0.1, 0, 1)
    expect(next.balls[0].pos.x).toBeCloseTo(10)
    expect(next.balls[0].pos.y).toBeCloseTo(0)
  })

  it('applies gravity', () => {
    const state = makeBall(0, 0, 0, 0)
    const { state: next } = stepPhysics(state, [arena], 0.1, 500, 1)
    // vy = 0 + 500*0.1 = 50, y = 0 + 50*0.1 = 5
    expect(next.balls[0].vel.y).toBeCloseTo(50)
  })

  it('reflects ball off circle wall and emits collision event', () => {
    // ball near right edge moving right
    const state = makeBall(188, 0, 300, 0)
    const { state: next, collisions } = stepPhysics(state, [arena], 0.1, 0, 1)
    // ball should have bounced (vx negative)
    expect(next.balls[0].vel.x).toBeLessThan(0)
    expect(collisions).toHaveLength(1)
    expect(collisions[0].type).toBe('wall')
  })

  it('advances time by dt', () => {
    const state = makeBall(0, 0, 0, 0)
    const { state: next } = stepPhysics(state, [arena], 0.1, 0, 1)
    expect(next.time).toBeCloseTo(0.1)
  })
})
