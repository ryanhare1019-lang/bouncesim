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

    // Pre-compute spiral ring base data (seeded, so deterministic)
    let baseRings: RingInfo[] | null = null
    if (capturedResult.config.simType === 'spiral') {
      const scene = buildSpiralScene(capturedResult.config)
      baseRings = scene.rings
    }

    const startTime = performance.now()
    let nextEventIndex = 0
    let lastLoopCount = 0

    function tick(now: number) {
      const elapsedSec = (now - startTime) / 1000
      const loopCount = Math.floor(elapsedSec / simDuration)
      const loopedTime = elapsedSec % simDuration

      // Reset audio cursor on each loop
      if (loopCount > lastLoopCount) {
        nextEventIndex = 0
        lastLoopCount = loopCount
      }

      // Map elapsed time → frame index (time-based, no fps cap)
      const frameIndex = Math.min(
        Math.floor((loopedTime / simDuration) * frames.length),
        frames.length - 1,
      )
      const state = frames[frameIndex]!
      const simTime = state.time

      // Fire audio events up to current sim time
      while (nextEventIndex < events.length && events[nextEventIndex]!.time <= simTime) {
        audioEngine?.onCollision()
        nextEventIndex++
      }

      renderer.clear()

      const simType = capturedResult.config.simType

      if (simType === 'circle-spikes') {
        renderer.renderCircleArena(280, 12, 0, new Set())
      } else if (simType === 'spiral' && baseRings) {
        // Animate ring gaps by applying rotation for elapsed sim time
        const animatedRings = baseRings.map(ring => ({
          radius: ring.radius,
          gapAngle: ring.gapAngle + ring.rotationSpeed * simTime,
          gapSize: ring.gapSize,
        }))
        renderer.renderSpiralRings(animatedRings)
      } else if (simType === 'multi-ball') {
        renderer.renderCircleArena(280, 0, 0, new Set())
      }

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
