import type { Ball } from '../physics/engine'

const GENERATION_COLORS = [
  '#facc15', '#3b82f6', '#22c55e', '#f97316',
  '#ef4444', '#06b6d4', '#ec4899', '#a855f7',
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
    this.scale = Math.min(width, height) / 700
  }

  clear(): void {
    this.ctx.fillStyle = '#000000'
    this.ctx.fillRect(0, 0, this.width, this.height)
  }

  private tx(x: number): number { return this.cx + x * this.scale }
  private ty(y: number): number { return this.cy + y * this.scale }
  private ts(r: number): number { return r * this.scale }

  renderCircleArena(
    arenaRadius: number,
    spikeCount: number,
    angleOffset: number,
    flashBallIds: Set<string>,
  ): void {
    void flashBallIds
    const ctx = this.ctx
    const r = this.ts(arenaRadius)

    // Arena circle
    ctx.shadowBlur = 18
    ctx.shadowColor = '#a855f7'
    ctx.beginPath()
    ctx.arc(this.cx, this.cy, r, 0, Math.PI * 2)
    ctx.strokeStyle = '#a855f7'
    ctx.lineWidth = 4
    ctx.stroke()
    ctx.shadowBlur = 0

    // Spikes — glowing purple triangles
    const spikeHalfAngle = 0.18
    const spikeInset = 40

    for (let i = 0; i < spikeCount; i++) {
      const angle = angleOffset + (i / spikeCount) * Math.PI * 2
      const tipRadius = arenaRadius - spikeInset

      const tipX = this.tx(tipRadius * Math.cos(angle))
      const tipY = this.ty(tipRadius * Math.sin(angle))
      const b1x = this.tx(arenaRadius * Math.cos(angle - spikeHalfAngle))
      const b1y = this.ty(arenaRadius * Math.sin(angle - spikeHalfAngle))
      const b2x = this.tx(arenaRadius * Math.cos(angle + spikeHalfAngle))
      const b2y = this.ty(arenaRadius * Math.sin(angle + spikeHalfAngle))

      ctx.shadowBlur = 16
      ctx.shadowColor = '#a855f7'
      ctx.beginPath()
      ctx.moveTo(b1x, b1y)
      ctx.lineTo(tipX, tipY)
      ctx.lineTo(b2x, b2y)
      ctx.closePath()
      ctx.fillStyle = '#a855f7'
      ctx.fill()
      ctx.shadowBlur = 0
    }
  }

  // Smooth arc-based spiral rings — gap moves fluidly, broken rings fade out
  renderSpiralRings(
    rings: Array<{ radius: number; gapAngle: number; gapSize: number }>,
    brokenRingTimes: Map<number, number> = new Map(),
    simTime: number = 0,
  ): void {
    const ctx = this.ctx
    const FADE_DURATION = 0.35

    ctx.lineWidth = 3

    for (let i = 0; i < rings.length; i++) {
      const brokenAt = brokenRingTimes.get(i)
      let alpha = 1

      if (brokenAt !== undefined) {
        const elapsed = simTime - brokenAt
        if (elapsed >= FADE_DURATION) continue
        alpha = 1 - elapsed / FADE_DURATION
      }

      const ring = rings[i]!
      const r = this.ts(ring.radius)

      const gapStart = ring.gapAngle - ring.gapSize / 2
      const gapEnd = ring.gapAngle + ring.gapSize / 2

      const color = i < 2 ? '#f59e0b' : i < 4 ? '#f97316' : '#ec4899'

      ctx.globalAlpha = alpha
      ctx.shadowBlur = 20
      ctx.shadowColor = color
      ctx.strokeStyle = color
      ctx.beginPath()
      ctx.arc(this.cx, this.cy, r, gapEnd, gapStart + Math.PI * 2)
      ctx.stroke()
      ctx.shadowBlur = 0
      ctx.globalAlpha = 1
    }
  }

  renderBallTrails(
    trails: Map<string, Array<{ x: number; y: number; r: number }>>,
    balls: Ball[],
  ): void {
    const ctx = this.ctx

    for (const ball of balls) {
      const trail = trails.get(ball.id)
      if (!trail || trail.length < 2) continue

      const color = GENERATION_COLORS[ball.generation % GENERATION_COLORS.length]!

      for (let i = 0; i < trail.length; i++) {
        const t = i / trail.length // 0 = oldest, 1 = newest
        const point = trail[i]!
        ctx.globalAlpha = t * 0.45
        const r = Math.max(1, this.ts(point.r) * (0.25 + t * 0.75))
        ctx.beginPath()
        ctx.arc(this.tx(point.x), this.ty(point.y), r, 0, Math.PI * 2)
        ctx.fillStyle = color
        ctx.fill()
      }
    }
    ctx.globalAlpha = 1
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

      // Strong glow — two passes for intensity
      ctx.shadowBlur = 30
      ctx.shadowColor = color
      ctx.beginPath()
      ctx.arc(x, y, r, 0, Math.PI * 2)
      ctx.fillStyle = fillColor
      ctx.fill()

      // Second pass: tighter core glow
      ctx.shadowBlur = 10
      ctx.shadowColor = '#ffffff'
      ctx.beginPath()
      ctx.arc(x, y, r * 0.6, 0, Math.PI * 2)
      ctx.fillStyle = fillColor
      ctx.fill()

      ctx.shadowBlur = 0
    }
  }
}
