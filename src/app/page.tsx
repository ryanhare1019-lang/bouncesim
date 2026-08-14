'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { SimCanvas } from '@/components/SimCanvas'
import { findBestSim, type ScoredResult } from '@/lib/physics/scorer'

export default function LandingPage() {
  const [demoResult, setDemoResult] = useState<ScoredResult | null>(null)

  useEffect(() => {
    findBestSim(
      {
        simType: 'circle-spikes',
        duration: 60,
        gravity: 120,
        restitution: 0.85,
        evolveVariant: 'grow',
      },
      () => {},
    ).then(setDemoResult)
  }, [])

  return (
    <main className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center gap-8 p-6">
      <div className="text-center">
        <h1 className="text-white text-4xl font-bold mb-2">BounceSync</h1>
        <p className="text-zinc-400 text-lg">Generate satisfying physics videos for TikTok &amp; Reels</p>
      </div>

      <div className="flex flex-col md:flex-row items-center gap-8">
        <div className="h-80 w-auto">
          <SimCanvas result={demoResult} audioEngine={null} />
        </div>
        <div className="flex flex-col gap-4 max-w-xs">
          <p className="text-zinc-300 text-base">
            Auto-generates the most entertaining ball simulation, picks the best run, and exports a 9:16 MP4 with music synced to every bounce.
          </p>
          <Link
            href="/create"
            className="px-6 py-3 bg-purple-600 hover:bg-purple-500 text-white font-semibold rounded-xl text-center transition-colors"
          >
            Start Creating →
          </Link>
        </div>
      </div>
    </main>
  )
}
