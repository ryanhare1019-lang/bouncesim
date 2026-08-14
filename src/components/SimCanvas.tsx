'use client'
import { useRef, useEffect } from 'react'
import { CanvasRenderer } from '@/lib/renderer/canvasRenderer'
import { buildSpiralScene } from '@/lib/physics/sims/spiralEscape'
import type { ScoredResult } from '@/lib/physics/scorer'
import type { AudioEngine } from '@/lib/audio/audioEngine'
import type { RingInfo } from '@/lib/physics/sims/spiralEscape'

interface Props {
  result: ScoredResult | null
  audioEngine: AudioEngine | null
}

function ballDist(ball: { pos: { x: number; y: number } }): number {
  return Math.sqrt(ball.pos.x ** 2 + ball.pos.y ** 2)
}

export function SimCanvas({ result, audioEngine }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const animRef = useRef<number>(0)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')!
    const renderer = new CanvasRenderer(ctx, canvas.width, canvas.height)

    if (!result) {
      renderer.clear()
      return
    }

    const capturedResult = result
    const frames = capturedResult.frames
    const events = capturedResult.events
    const simDuration = capturedResult.config.duration
    const simType = capturedResult.config.simType

    // Pre-build spiral ring data from seed (deterministic)
    let baseRings: RingInfo[] | null = null
    if (simType === 'spiral') {
      baseRings = buildSpiralScene(capturedResult.config).rings
    }

    const startTime = performance.now()
    let nextEventIndex = 0
    let lastLoopCount = 0
    const brokenRings = new Set<number>()
    // Maps ring index → simTime it was broken (for fade-out animation)
    const brokenRingTimes = new Map<number, number>()
    const trails = new Map<string, Array<{ x: number; y: number; r: number }>>()
    const MAX_TRAIL = 28

    function tick(now: number) {
      const elapsedSec = (now - startTime) / 1000
      const loopCount = Math.floor(elapsedSec / simDuration)
      const loopedTime = elapsedSec % simDuration

      if (loopCount > lastLoopCount) {
        nextEventIndex = 0
        lastLoopCount = loopCount
        brokenRings.clear()
        brokenRingTimes.clear()
        trails.clear()
      }

      // Time-based frame lookup — no fps cap, runs at native refresh rate
      const frameIndex = Math.min(
        Math.floor((loopedTime / simDuration) * frames.length),
        frames.length - 1,
      )
      const state = frames[frameIndex]!
      const simTime = state.time

      // Fire collision audio at correct sim time
      while (nextEventIndex < events.length && events[nextEventIndex]!.time <= simTime) {
        audioEngine?.onCollision()
        nextEventIndex++
      }

      if (baseRings && state.balls[0]) {
        const d = ballDist(state.balls[0])
        baseRings.forEach((ring, i) => {
          if (!brokenRings.has(i) && d > ring.radius) {
            brokenRings.add(i)
            brokenRingTimes.set(i, simTime)
          }
        })
      }

      // Update trails
      for (const ball of state.balls) {
        const trail = trails.get(ball.id) ?? []
        trail.push({ x: ball.pos.x, y: ball.pos.y, r: ball.radius })
        if (trail.length > MAX_TRAIL) trail.shift()
        trails.set(ball.id, trail)
      }

      renderer.clear()

      if (simType === 'circle-spikes') {
        renderer.renderCircleArena(280, 12, 0, new Set())
      } else if (simType === 'spiral' && baseRings) {
        const animatedRings = baseRings.map(ring => ({
          radius: ring.radius,
          gapAngle: ring.gapAngle + ring.rotationSpeed * simTime,
          gapSize: ring.gapSize,
        }))
        renderer.renderSpiralRings(animatedRings, brokenRingTimes, simTime)
      } else if (simType === 'multi-ball') {
        renderer.renderCircleArena(280, 0, 0, new Set())
      }

      renderer.renderBallTrails(trails, state.balls)
      renderer.renderBalls(state.balls, new Set())

      animRef.current = requestAnimationFrame(tick)
    }

    audioEngine?.start()
    animRef.current = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(animRef.current)
      audioEngine?.dispose()
    }
  }, [result, audioEngine])

  return (
    <canvas
      ref={canvasRef}
      width={405}
      height={720}
      className="rounded-xl border border-zinc-800 bg-black"
      style={{ maxHeight: '70vh', width: 'auto' }}
    />
  )
}
