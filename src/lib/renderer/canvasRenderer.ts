import type { Ball } from '../physics/engine'

// Generation colors cycling for multi-ball sims
const GENERATION_COLORS = [
  '#a855f7', '#3b82f6', '#22c55e', '#f59e0b',
  '#ef4444', '#06b6d4', '#ec4899', '#84cc16',
]

export class CanvasRenderer {
  private ctx: CanvasRenderingContext2D
  private width: number
  private height: number
  private cx: number
  private cy: number
  private scale: number

  constructor(ctx: CanvasRenderingContext2D, width: number, height: number) {
    this.ctx = ctx
    this.width = width
    this.height = height
    this.cx = width / 2
    this.cy = height / 2
    // Scale simulation coords (arena ~300px radius) to canvas
    this.scale = Math.min(width, height) / 700
  }

  clear(): void {
    this.ctx.fillStyle = '#000000'
    this.ctx.fillRect(0, 0, this.width, this.height)
  }

  /** Translate simulation x → canvas x */
  private tx(x: number): number {
    return this.cx + x * this.scale
  }

  /** Translate simulation y → canvas y */
  private ty(y: number): number {
    return this.cy + y * this.scale
  }

  /** Scale a simulation radius → canvas radius */
  private ts(r: number): number {
    return r * this.scale
  }

  renderCircleArena(
    arenaRadius: number,
    spikeCount: number,
    angleOffset: number,
    flashBallIds: Set<string>,
  ): void {
    // flashBallIds is consumed by renderBalls; unused here but kept in signature for API consistency
    void flashBallIds

    const ctx = this.ctx
    const r = this.ts(arenaRadius)

    // Arena circle border
    ctx.beginPath()
    ctx.arc(this.cx, this.cy, r, 0, Math.PI * 2)
    ctx.strokeStyle = '#a855f7'
    ctx.lineWidth = 2
    ctx.stroke()

    // Spikes — filled purple triangles pointing inward
    const spikeHalfAngle = 0.18  // radians, half-width of spike base on arena circumference
    const spikeInset = 40        // how far the tip is inward from the arena edge (sim units)

    for (let i = 0; i < spikeCount; i++) {
      const angle = angleOffset + (i / spikeCount) * Math.PI * 2
      const tipRadius = arenaRadius - spikeInset

      const tipX = this.tx(tipRadius * Math.cos(angle))
      const tipY = this.ty(tipRadius * Math.sin(angle))
      const b1x = this.tx(arenaRadius * Math.cos(angle - spikeHalfAngle))
      const b1y = this.ty(arenaRadius * Math.sin(angle - spikeHalfAngle))
      const b2x = this.tx(arenaRadius * Math.cos(angle + spikeHalfAngle))
      const b2y = this.ty(arenaRadius * Math.sin(angle + spikeHalfAngle))

      ctx.beginPath()
      ctx.moveTo(b1x, b1y)
      ctx.lineTo(tipX, tipY)
      ctx.lineTo(b2x, b2y)
      ctx.closePath()
      ctx.fillStyle = '#a855f7'
      ctx.fill()
    }
  }

  renderSpiralRings(
    rings: Array<{ radius: number; gapAngle: number; gapSize: number }>,
  ): void {
    const ctx = this.ctx
    const SEGMENTS = 64

    ctx.strokeStyle = '#f59e0b'
    ctx.lineWidth = 3

    for (const ring of rings) {
      const r = this.ts(ring.radius)
      const step = (Math.PI * 2) / SEGMENTS

      ctx.beginPath()
      for (let i = 0; i < SEGMENTS; i++) {
        const a1 = i * step
        const a2 = (i + 1) * step
        const mid = (a1 + a2) / 2

        // Check if this segment falls inside the gap
        const diff = ((mid - ring.gapAngle) + Math.PI * 3) % (Math.PI * 2) - Math.PI
        if (Math.abs(diff) < ring.gapSize / 2) continue

        ctx.moveTo(this.cx + r * Math.cos(a1), this.cy + r * Math.sin(a1))
        ctx.lineTo(this.cx + r * Math.cos(a2), this.cy + r * Math.sin(a2))
      }
      ctx.stroke()
    }
  }

  renderBalls(balls: Ball[], flashBallIds: Set<string>): void {
    const ctx = this.ctx

    for (const ball of balls) {
      const x = this.tx(ball.pos.x)
      const y = this.ty(ball.pos.y)
      const r = this.ts(ball.radius)
      const isFlashing = flashBallIds.has(ball.id)
      const color = GENERATION_COLORS[ball.generation % GENERATION_COLORS.length]!
      const fillColor = isFlashing ? '#ffffff' : color

      // Glow pass first (behind the solid fill)
      ctx.shadowBlur = 12
      ctx.shadowColor = color

      ctx.beginPath()
      ctx.arc(x, y, r, 0, Math.PI * 2)
      ctx.fillStyle = fillColor
      ctx.fill()

      // Reset shadow so it doesn't bleed into other draws
      ctx.shadowBlur = 0
    }
  }
}
