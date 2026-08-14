import { vec2 } from '../vec2'
import { stepPhysics } from '../stepper'
import { createPRNG } from '../seededRandom'
import type { SimConfig, SimState, Surface, CollisionEvent, Ball } from '../engine'
import type { SimRunResult } from '../engine'

const ARENA_RADIUS = 280
const BALL_RADIUS = 12
const MAX_BALLS = 64
const DT = 1 / 60

export function runMultiBall(
  config: SimConfig,
  onFrame?: (state: SimState, collisions: CollisionEvent[]) => void,
): SimRunResult {
  const rng = createPRNG(config.seed)

  const surfaces: Surface[] = [
    { type: 'circle', center: { x: 0, y: 0 }, radius: ARENA_RADIUS },
  ]

  let state: SimState = {
    balls: [{
      id: 'b0',
      pos: { x: 0, y: 0 },
      vel: { x: (rng() - 0.5) * 400, y: (rng() - 0.5) * 400 },
      radius: BALL_RADIUS,
      generation: 0,
    }],
    time: 0,
    done: false,
  }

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

      // Spawn: each wall collision spawns a clone if under max
      const wallHits = collisions.filter(c => c.type === 'wall')
      const newBalls: Ball[] = []
      for (const hit of wallHits) {
        if (next.balls.length + newBalls.length >= MAX_BALLS) break
        const parent = next.balls.find(b => b.id === hit.ballId)
        if (!parent) continue

        // Clone with slightly perturbed velocity
        const angle = Math.atan2(parent.vel.y, parent.vel.x) + (rng() - 0.5) * 0.6
        const speed = vec2.len(parent.vel) * 0.9
        newBalls.push({
          id: `b${nextBallId++}`,
          pos: { ...parent.pos },
          vel: { x: Math.cos(angle) * speed, y: Math.sin(angle) * speed },
          radius: Math.max(BALL_RADIUS * 0.85, parent.radius * 0.85),
          generation: parent.generation + 1,
        })
      }
      next.balls = [...next.balls, ...newBalls]
    }

    state = next
    if (frameCount % 2 === 0) frames.push({ ...state, balls: state.balls.map(b => ({ ...b })) })
    frameCount++

    if (onFrame) onFrame(state, collisions)
  }

  return { events: allEvents, finalState: state, frames }
}
