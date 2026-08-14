import { stepPhysics } from '../stepper'
import { createPRNG } from '../seededRandom'
import type { SimConfig, SimState, Surface, CollisionEvent, Ball } from '../engine'
// SimRunResult is defined in engine.ts — import from there
import type { SimRunResult } from '../engine'

export interface SpikeInfo {
  tip: { x: number; y: number }
  base1: { x: number; y: number }
  base2: { x: number; y: number }
}

const ARENA_RADIUS = 280
const SPIKE_COUNT = 12
const SPIKE_DEPTH = 40   // how far spikes protrude inward
const SPIKE_WIDTH = 0.18 // radians half-width at base
const BALL_RADIUS = 12
const DT = 1 / 60
const GROW_PER_BOUNCE = 0.4
const GROW_CAP = 40

export function buildCircleSpikesScene(config: SimConfig): {
  surfaces: Surface[]
  initialState: SimState
  spikes: SpikeInfo[]
} {
  const rng = createPRNG(config.seed)
  const angleOffset = rng() * Math.PI * 2

  const spikes: SpikeInfo[] = []
  const surfaces: Surface[] = [
    { type: 'circle', center: { x: 0, y: 0 }, radius: ARENA_RADIUS },
  ]

  for (let i = 0; i < SPIKE_COUNT; i++) {
    const angle = angleOffset + (i / SPIKE_COUNT) * Math.PI * 2
    const tip = {
      x: (ARENA_RADIUS - SPIKE_DEPTH) * Math.cos(angle),
      y: (ARENA_RADIUS - SPIKE_DEPTH) * Math.sin(angle),
    }
    const base1 = {
      x: ARENA_RADIUS * Math.cos(angle - SPIKE_WIDTH),
      y: ARENA_RADIUS * Math.sin(angle - SPIKE_WIDTH),
    }
    const base2 = {
      x: ARENA_RADIUS * Math.cos(angle + SPIKE_WIDTH),
      y: ARENA_RADIUS * Math.sin(angle + SPIKE_WIDTH),
    }
    spikes.push({ tip, base1, base2 })
    // Two edges of each spike
    surfaces.push({ type: 'segment', a: base1, b: tip, collisionType: 'spike' })
    surfaces.push({ type: 'segment', a: tip, b: base2, collisionType: 'spike' })
  }

  const startVx = (rng() - 0.5) * 300
  const startVy = (rng() - 0.5) * 300

  const initialState: SimState = {
    balls: [{
      id: 'b0',
      pos: { x: 0, y: 0 },
      vel: { x: startVx, y: startVy },
      radius: BALL_RADIUS,
      generation: 0,
    }],
    time: 0,
    done: false,
  }

  return { surfaces, initialState, spikes }
}

export function runCircleSpikes(
  config: SimConfig,
  onFrame?: (state: SimState, collisions: CollisionEvent[]) => void,
): SimRunResult {
  const { surfaces, initialState } = buildCircleSpikesScene(config)
  let state = initialState
  const allEvents: CollisionEvent[] = []
  const frames: SimState[] = []
  let frameCount = 0
  let nextBallId = 1

  while (state.time < config.duration) {
    const { state: next, collisions } = stepPhysics(
      state, surfaces, DT, config.gravity, config.restitution
    )

    if (collisions.length > 0) {
      allEvents.push(...collisions)

      // Handle evolve mechanic
      if (config.evolveVariant === 'grow') {
        next.balls = next.balls.map(b => ({
          ...b,
          radius: Math.min(
            b.radius + GROW_PER_BOUNCE * collisions.filter(c => c.ballId === b.id).length,
            GROW_CAP,
          ),
        }))
      } else if (config.evolveVariant === 'double') {
        const spikeHits = collisions.filter(c => c.type === 'spike')
        const newBalls: Ball[] = []
        for (const hit of spikeHits) {
          const parent = next.balls.find(b => b.id === hit.ballId)
          if (parent && next.balls.length + newBalls.length < 16) {
            newBalls.push({
              id: `b${nextBallId++}`,
              pos: { ...parent.pos },
              vel: { x: -parent.vel.x * 0.8, y: -parent.vel.y * 0.8 },
              radius: parent.radius * 0.8,
              generation: parent.generation + 1,
            })
          }
        }
        next.balls = [...next.balls, ...newBalls]
      }
    }

    state = next

    // Sample every other frame for rendering
    if (frameCount % 2 === 0) frames.push({ ...state, balls: state.balls.map(b => ({ ...b })) })
    frameCount++

    if (onFrame) onFrame(state, collisions)
  }

  return { events: allEvents, finalState: state, frames }
}
