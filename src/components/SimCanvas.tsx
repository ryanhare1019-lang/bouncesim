'use client'
import { useRef, useEffect } from 'react'
import { CanvasRenderer } from '@/lib/renderer/canvasRenderer'
import type { ScoredResult } from '@/lib/physics/scorer'
import type { AudioEngine } from '@/lib/audio/audioEngine'

interface Props {
  result: ScoredResult | null
  audioEngine: AudioEngine | null
}

export function SimCanvas({ result, audioEngine }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const animRef = useRef<number>(0)
  const frameIndexRef = useRef(0)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')!
    const renderer = new CanvasRenderer(ctx, canvas.width, canvas.height)

    if (!result) {
      renderer.clear()
      return
    }

    // Capture result in a non-nullable local so the closure sees the narrowed type
    const capturedResult = result

    frameIndexRef.current = 0
    const frames = capturedResult.frames
    const events = capturedResult.events
    let lastFrameTime = performance.now()
    const frameDuration = 1000 / 30 // 30fps playback
    let nextEventIndex = 0

    function tick(now: number) {
      if (now - lastFrameTime < frameDuration) {
        animRef.current = requestAnimationFrame(tick)
        return
      }
      lastFrameTime = now

      const i = frameIndexRef.current % frames.length
      // Reset audio index when playback loops
      if (i === 0 && frameIndexRef.current > 0) {
        nextEventIndex = 0
      }
      const state = frames[i]
      frameIndexRef.current++

      // Fire collision audio events that fall within the current simulation time
      const simTime = state.time
      while (nextEventIndex < events.length && events[nextEventIndex]!.time <= simTime) {
        audioEngine?.onCollision()
        nextEventIndex++
      }

      renderer.clear()

      if (capturedResult.config.simType === 'circle-spikes') {
        renderer.renderCircleArena(280, 12, 0, new Set())
      } else if (capturedResult.config.simType === 'spiral') {
        // Spiral rings are encoded in events/state — render balls only for now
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
