export interface Vec2 {
  x: number
  y: number
}

export const vec2 = {
  add: (a: Vec2, b: Vec2): Vec2 => ({ x: a.x + b.x, y: a.y + b.y }),
  sub: (a: Vec2, b: Vec2): Vec2 => ({ x: a.x - b.x, y: a.y - b.y }),
  scale: (a: Vec2, s: number): Vec2 => ({ x: a.x * s, y: a.y * s }),
  dot: (a: Vec2, b: Vec2): number => a.x * b.x + a.y * b.y,
  len: (a: Vec2): number => Math.sqrt(a.x * a.x + a.y * a.y),
  norm: (a: Vec2): Vec2 => {
    const l = Math.sqrt(a.x * a.x + a.y * a.y)
    return l === 0 ? { x: 0, y: 0 } : { x: a.x / l, y: a.y / l }
  },
  reflect: (v: Vec2, n: Vec2): Vec2 => {
    const d = 2 * (v.x * n.x + v.y * n.y)
    return { x: v.x - d * n.x, y: v.y - d * n.y }
  },
  dist: (a: Vec2, b: Vec2): number => {
    const dx = a.x - b.x
    const dy = a.y - b.y
    return Math.sqrt(dx * dx + dy * dy)
  },
}
