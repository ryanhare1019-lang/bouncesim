import type { Vec2 } from './vec2'

export interface Ball {
  id: string
  pos: Vec2
  vel: Vec2
  radius: number
  generation: number
}

export interface CollisionEvent {
  type: 'wall' | 'spike' | 'ring'
  time: number   // simulation seconds
  ballId: string
}

export interface SimState {
  balls: Ball[]
  time: number   // simulation seconds elapsed
  done: boolean
}

export interface CircleSurface {
  type: 'circle'
  center: Vec2
  radius: number
}

export interface SegmentSurface {
  type: 'segment'
  a: Vec2
  b: Vec2
  collisionType: 'spike' | 'ring'
}

export type Surface = CircleSurface | SegmentSurface

export interface SimConfig {
  seed: number
  simType: 'circle-spikes' | 'spiral' | 'multi-ball'
  duration: number       // target seconds
  gravity: number        // px/s^2, default 500
  restitution: number    // 0-1, default 0.85
  evolveVariant?: 'grow' | 'double'   // circle-spikes only
}

// Defined here (not in circleSpikes.ts) so all sims can import without circular deps
export interface SimRunResult {
  events: CollisionEvent[]
  finalState: SimState
  frames: SimState[]   // sampled every 2nd physics frame for rendering
}
