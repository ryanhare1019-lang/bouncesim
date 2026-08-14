import { runCircleSpikes } from './sims/circleSpikes'
import { runSpiralEscape } from './sims/spiralEscape'
import { runMultiBall } from './sims/multiBall'
import type { SimConfig, SimState, CollisionEvent, SimRunResult } from './engine'

export interface ScoredResult extends SimRunResult {
  seed: number
  score: number
  config: SimConfig  // stored so SimCanvas and render route can access simType etc.
}

export function scoreSim(
  events: CollisionEvent[],
  finalState: SimState,
  config: SimConfig,
): number {
  if (events.length === 0) return 0

  // densityScore (40%): reward escalating collision frequency (second half > first half)
  const firstHalf = events.filter(e => e.time < config.duration / 2).length
  const secondHalf = events.length - firstHalf
  const escalation = secondHalf > 0 ? Math.min(secondHalf / (firstHalf + 1), 3) : 0
  const densityScore = Math.min(escalation / 3, 1) * 100

  // survivalScore (35%): how close finalState.time is to config.duration
  const survivalRatio = Math.min(finalState.time / config.duration, 1)
  const survivalScore = survivalRatio * 100

  // visualScore (25%): average ball count (capped at 8 for 100%)
  const avgBalls = finalState.balls.length
  const visualScore = Math.min(avgBalls / 8, 1) * 100

  return Math.round(densityScore * 0.4 + survivalScore * 0.35 + visualScore * 0.25)
}

function runSim(config: SimConfig): SimRunResult {
  switch (config.simType) {
    case 'circle-spikes': return runCircleSpikes(config)
    case 'spiral':        return runSpiralEscape(config)
    case 'multi-ball':    return runMultiBall(config)
  }
}

export async function findBestSim(
  baseConfig: Omit<SimConfig, 'seed'>,
  onProgress: (batch: number, count: number, bestScore: number) => void,
): Promise<ScoredResult> {
  const BATCH_SIZE = 20
  const MAX_BATCHES = 5
  const SCORE_THRESHOLD = 70

  let bestResult: ScoredResult | null = null
  let seedCounter = Math.floor(Math.random() * 100000)

  for (let batch = 0; batch < MAX_BATCHES; batch++) {
    for (let i = 0; i < BATCH_SIZE; i++) {
      const seed = seedCounter++
      const config: SimConfig = { ...baseConfig, seed }
      const result = runSim(config)
      const score = scoreSim(result.events, result.finalState, config)

      if (!bestResult || score > bestResult.score) {
        bestResult = { ...result, seed, score, config }
      }

      onProgress(batch, batch * BATCH_SIZE + i + 1, bestResult.score)

      // Yield to event loop every 5 sims so UI stays responsive
      if ((i + 1) % 5 === 0) {
        await new Promise<void>(resolve => setTimeout(resolve, 0))
      }
    }

    if (bestResult && bestResult.score >= SCORE_THRESHOLD) break
  }

  return bestResult!
}
