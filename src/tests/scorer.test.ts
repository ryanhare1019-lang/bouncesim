import { describe, it, expect } from 'vitest'
import { scoreSim } from '../lib/physics/scorer'
import type { CollisionEvent, SimState, SimConfig } from '../lib/physics/engine'

const config: SimConfig = {
  seed: 1,
  simType: 'circle-spikes',
  duration: 60,
  gravity: 300,
  restitution: 0.85,
}

function makeEvents(count: number, spreadSecs: number): CollisionEvent[] {
  return Array.from({ length: count }, (_, i) => ({
    type: 'wall' as const,
    time: (i / count) * spreadSecs,
    ballId: 'b0',
  }))
}

function makeState(time: number): SimState {
  return {
    balls: [{ id: 'b0', pos: { x: 0, y: 0 }, vel: { x: 0, y: 0 }, radius: 12, generation: 0 }],
    time,
    done: false,
  }
}

describe('scoreSim', () => {
  it('returns a number 0-100', () => {
    const events = makeEvents(50, 60)
    const score = scoreSim(events, makeState(60), config)
    expect(score).toBeGreaterThanOrEqual(0)
    expect(score).toBeLessThanOrEqual(100)
  })

  it('gives higher score when sim runs close to target duration', () => {
    const eventsGood = makeEvents(50, 60)
    const eventsBad = makeEvents(5, 2)
    const scoreGood = scoreSim(eventsGood, makeState(60), config)
    const scoreBad = scoreSim(eventsBad, makeState(2), config)
    expect(scoreGood).toBeGreaterThan(scoreBad)
  })

  it('returns 0 for empty events', () => {
    const score = scoreSim([], makeState(1), config)
    expect(score).toBe(0)
  })
})
