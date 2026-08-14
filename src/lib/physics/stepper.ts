import { vec2 } from './vec2'
import type { SimState, Surface, CollisionEvent, Ball } from './engine'

// Returns closest point on segment ab to point p
function closestOnSegment(p: { x: number; y: number }, a: { x: number; y: number }, b: { x: number; y: number }) {
  const ab = vec2.sub(b, a)
  const ap = vec2.sub(p, a)
  const t = Math.max(0, Math.min(1, vec2.dot(ap, ab) / vec2.dot(ab, ab)))
  return vec2.add(a, vec2.scale(ab, t))
}

export function stepPhysics(
  state: SimState,
  surfaces: Surface[],
  dt: number,
  gravity: number,
  restitution: number,
): { state: SimState; collisions: CollisionEvent[] } {
  const collisions: CollisionEvent[] = []

  const balls: Ball[] = state.balls.map(ball => {
    // Apply gravity
    let vel = { x: ball.vel.x, y: ball.vel.y + gravity * dt }
    // Integrate position
    let pos = vec2.add(ball.pos, vec2.scale(vel, dt))
    const radius = ball.radius

    for (const surface of surfaces) {
      if (surface.type === 'circle') {
        const d = vec2.dist(pos, surface.center)
        if (d + radius >= surface.radius) {
          const outward = vec2.norm(vec2.sub(pos, surface.center))
          vel = vec2.scale(vec2.reflect(vel, outward), restitution)
          // Push ball back inside
          pos = vec2.add(surface.center, vec2.scale(outward, surface.radius - radius - 0.5))
          collisions.push({ type: 'wall', time: state.time + dt, ballId: ball.id })
        }
      } else if (surface.type === 'segment') {
        const closest = closestOnSegment(pos, surface.a, surface.b)
        const d = vec2.dist(pos, closest)
        if (d < radius) {
          const normal = vec2.norm(vec2.sub(pos, closest))
          vel = vec2.scale(vec2.reflect(vel, normal), restitution)
          pos = vec2.add(closest, vec2.scale(normal, radius + 0.5))
          collisions.push({ type: surface.collisionType, time: state.time + dt, ballId: ball.id })
        }
      }
    }

    return { ...ball, pos, vel, radius }
  })

  return {
    state: { ...state, balls, time: state.time + dt },
    collisions,
  }
}
