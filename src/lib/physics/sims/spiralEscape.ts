import { vec2 } from '../vec2'
import { stepPhysics } from '../stepper'
import { createPRNG } from '../seededRandom'
import type { SimConfig, SimState, Surface, CollisionEvent } from '../engine'
import type { SimRunResult } from '../engine'

export interface RingInfo {
  radius: number
  gapAngle: number       // current gap center in radians
  gapSize: number        // radians
  rotationSpeed: number  // radians/second
}

const RING_RADII = [80, 140, 200, 260, 320]
const SEGMENTS_PER_RING = 64  // approximate ring as segments
const DT = 1 / 60
const BALL_RADIUS = 12

function buildRingSegments(ring: RingInfo, center = { x: 0, y: 0 }): Surface[] {
  const segments: Surface[] = []
  const { radius, gapAngle, gapSize } = ring
  const step = (Math.PI * 2) / SEGMENTS_PER_RING

  for (let i = 0; i < SEGMENTS_PER_RING; i++) {
    const a1 = i * step
    const a2 = (i + 1) * step
    const midAngle = (a1 + a2) / 2

    // Skip segments within the gap
    const diff = ((midAngle - gapAngle) + Math.PI * 3) % (Math.PI * 2) - Math.PI
    if (Math.abs(diff) < gapSize / 2) continue

    segments.push({
      type: 'segment',
      a: { x: center.x + radius * Math.cos(a1), y: center.y + radius * Math.sin(a1) },
      b: { x: center.x + radius * Math.cos(a2), y: center.y + radius * Math.sin(a2) },
      collisionType: 'ring',
    })
  }
  return segments
}

export function buildSpiralScene(config: SimConfig): {
  surfaces: Surface[]
  initialState: SimState
  rings: RingInfo[]
} {
  const rng = createPRNG(config.seed)

  const rings: RingInfo[] = RING_RADII.map((radius, i) => ({
    radius,
    gapAngle: rng() * Math.PI * 2,
    gapSize: 0.6 - i * 0.05,  // outer rings have smaller gaps
    rotationSpeed: (rng() * 0.4 + 0.2) * (i % 2 === 0 ? 1 : -1),
  }))

  const surfaces: Surface[] = rings.flatMap(ring => buildRingSegments(ring))
  // Outer boundary
  surfaces.push({ type: 'circle', center: { x: 0, y: 0 }, radius: RING_RADII[RING_RADII.length - 1] + 10 })

  const initialState: SimState = {
    balls: [{
      id: 'b0',
      pos: { x: 0, y: (rng() - 0.5) * 20 },
      vel: { x: (rng() - 0.5) * 200, y: (rng() - 0.5) * 200 },
      radius: BALL_RADIUS,
      generation: 0,
    }],
    time: 0,
    done: false,
  }

  return { surfaces, initialState, rings }
}

export function runSpiralEscape(
  config: SimConfig,
  onFrame?: (state: SimState, collisions: CollisionEvent[], rings: RingInfo[]) => void,
): SimRunResult {
  let { surfaces: _surfaces, initialState, rings } = buildSpiralScene(config)
  let state = initialState
  const allEvents: CollisionEvent[] = []
  const frames: SimState[] = []
  let frameCount = 0

  while (state.time < config.duration && !state.done) {
    // Rotate rings and rebuild surfaces each frame
    rings = rings.map(ring => ({
      ...ring,
      gapAngle: ring.gapAngle + ring.rotationSpeed * DT,
    }))
    const currentSurfaces: Surface[] = [
      ...rings.flatMap(ring => buildRingSegments(ring)),
      { type: 'circle', center: { x: 0, y: 0 }, radius: RING_RADII[RING_RADII.length - 1] + 10 },
    ]

    const { state: next, collisions } = stepPhysics(
      state, currentSurfaces, DT, config.gravity, config.restitution
    )
    if (collisions.length > 0) allEvents.push(...collisions)

    state = next

    // Check if ball escaped the outermost ring (past its radius)
    const outerRadius = RING_RADII[RING_RADII.length - 1]
    if (state.balls.some(b => vec2.len(b.pos) > outerRadius - BALL_RADIUS - 5)) {
      state = { ...state, done: true }
    }

    if (frameCount % 2 === 0) frames.push({ ...state, balls: state.balls.map(b => ({ ...b })) })
    frameCount++

    if (onFrame) onFrame(state, collisions, rings)
  }

  return { events: allEvents, finalState: state, frames }
}
