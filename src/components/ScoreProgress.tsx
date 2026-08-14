'use client'

interface Props {
  batch: number
  count: number
  bestScore: number
  total: number
  isRunning: boolean
}

export function ScoreProgress({ batch, count, bestScore, total, isRunning }: Props) {
  if (!isRunning && count === 0) return null

  const pct = total > 0 ? (count / total) * 100 : 0

  return (
    <div className="flex flex-col gap-2 p-3 bg-zinc-900 rounded-lg border border-zinc-800">
      <div className="flex justify-between text-xs text-zinc-400">
        <span>{isRunning ? `Finding best run... ${count}/${total}` : `Best run found`}</span>
        <span className="text-purple-400 font-medium">Score: {bestScore}/100</span>
      </div>
      <div className="h-1.5 bg-zinc-700 rounded-full overflow-hidden">
        <div
          className="h-full bg-purple-500 rounded-full transition-all duration-200"
          style={{ width: `${isRunning ? pct : 100}%` }}
        />
      </div>
    </div>
  )
}
