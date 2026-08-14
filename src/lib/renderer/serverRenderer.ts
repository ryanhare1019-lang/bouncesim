import { createCanvas } from 'canvas'
import * as fs from 'fs'
import * as path from 'path'
import * as os from 'os'
import type { ScoredResult } from '../physics/scorer'
import type { SimState, Ball } from '../physics/engine'

const GENERATION_COLORS = [
  '#a855f7', '#3b82f6', '#22c55e', '#f59e0b',
  '#ef4444', '#06b6d4', '#ec4899', '#84cc16',
]

function renderFrame(
  state: SimState,
  simType: string,
  width: number,
  height: number,
  scale: number,
  angleOffset: number,
): Buffer {
  const canvas = createCanvas(width, height)
  const ctx = canvas.getContext('2d')
  const cx = width / 2
  const cy = height / 2

  // Background
  ctx.fillStyle = '#000000'
  ctx.fillRect(0, 0, width, height)

  if (simType === 'circle-spikes') {
    const arenaRadius = 280 * scale
    // Arena circle
    ctx.beginPath()
    ctx.arc(cx, cy, arenaRadius, 0, Math.PI * 2)
    ctx.strokeStyle = '#a855f7'
    ctx.lineWidth = 2 * scale
    ctx.stroke()

    // Spikes
    const SPIKE_COUNT = 12
    const SPIKE_DEPTH = 40 * scale
    const SPIKE_WIDTH = 0.18
    for (let i = 0; i < SPIKE_COUNT; i++) {
      const angle = angleOffset + (i / SPIKE_COUNT) * Math.PI * 2
      const outerR = arenaRadius
      const innerR = arenaRadius - SPIKE_DEPTH
      const tipX = cx + innerR * Math.cos(angle)
      const tipY = cy + innerR * Math.sin(angle)
      const b1x = cx + outerR * Math.cos(angle - SPIKE_WIDTH)
      const b1y = cy + outerR * Math.sin(angle - SPIKE_WIDTH)
      const b2x = cx + outerR * Math.cos(angle + SPIKE_WIDTH)
      const b2y = cy + outerR * Math.sin(angle + SPIKE_WIDTH)
      ctx.beginPath()
      ctx.moveTo(b1x, b1y)
      ctx.lineTo(tipX, tipY)
      ctx.lineTo(b2x, b2y)
      ctx.closePath()
      ctx.fillStyle = '#a855f7'
      ctx.fill()
    }
  }

  // Balls
  for (const ball of state.balls) {
    const x = cx + ball.pos.x * scale
    const y = cy + ball.pos.y * scale
    const r = ball.radius * scale
    const color = GENERATION_COLORS[ball.generation % GENERATION_COLORS.length]
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fillStyle = color
    ctx.fill()
  }

  return canvas.toBuffer('image/png')
}

export async function renderToFrames(
  result: ScoredResult,
  width: number,
  height: number,
  fps: number,
): Promise<string> {
  const framesDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bouncesync-'))
  const scale = Math.min(width, height) / 700
  const angleOffset = 0
  const { frames, config } = result
  const totalFrames = Math.ceil(config.duration * fps)
  const framesPerSimFrame = frames.length / totalFrames

  for (let i = 0; i < totalFrames; i++) {
    const simFrameIndex = Math.min(Math.floor(i * framesPerSimFrame), frames.length - 1)
    const state = frames[simFrameIndex]
    const buf = renderFrame(state, config.simType, width, height, scale, angleOffset)
    const filename = path.join(framesDir, `frame${String(i).padStart(6, '0')}.png`)
    fs.writeFileSync(filename, buf)
  }

  return framesDir
}
