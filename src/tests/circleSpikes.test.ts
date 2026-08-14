import { describe, it, expect } from 'vitest'
import { runCircleSpikes, buildCircleSpikesScene } from '../lib/physics/sims/circleSpikes'
import type { SimConfig } from '../lib/physics/engine'

const baseConfig: SimConfig = {
  seed: 42,
  simType: 'circle-spikes',
  duration: 5,
  gravity: 300,
  restitution: 0.85,
  evolveVariant: 'grow',
}

describe('buildCircleSpikesScene', () => {
  it('returns 12 spikes by default', () => {
    const { spikes } = buildCircleSpikesScene(baseConfig)
    expect(spikes).toHaveLength(12)
  })

  it('returns one ball at center', () => {
    const { initialState } = buildCircleSpikesScene(baseConfig)
    expect(initialState.balls).toHaveLength(1)
    expect(initialState.balls[0].pos).toEqual({ x: 0, y: 0 })
  })
})

describe('runCircleSpikes', () => {
  it('runs for approximately the target duration', () => {
    const result = runCircleSpikes(baseConfig)
    expect(result.finalState.time).toBeGreaterThan(4)
    expect(result.finalState.time).toBeLessThanOrEqual(5.1)
  })

  it('is deterministic: same seed = same events', () => {
    const r1 = runCircleSpikes(baseConfig)
    const r2 = runCircleSpikes(baseConfig)
    expect(r1.events.length).toBe(r2.events.length)
    expect(r1.finalState.balls[0].pos.x).toBeCloseTo(r2.finalState.balls[0].pos.x)
  })

  it('emits at least one collision event', () => {
    const result = runCircleSpikes(baseConfig)
    expect(result.events.length).toBeGreaterThan(0)
  })

  it('grow variant increases ball radius over time', () => {
    const result = runCircleSpikes({ ...baseConfig, evolveVariant: 'grow' })
    const initial = 12
    expect(result.finalState.balls[0].radius).toBeGreaterThan(initial)
  })
})
