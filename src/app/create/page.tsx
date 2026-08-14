'use client'
import { useState, useCallback, useRef, useEffect } from 'react'
import { ConfigPanel } from '@/components/ConfigPanel'
import { SimCanvas } from '@/components/SimCanvas'
import { ScoreProgress } from '@/components/ScoreProgress'
import { ExportControls } from '@/components/ExportControls'
import { findBestSim } from '@/lib/physics/scorer'
import { AudioEngine } from '@/lib/audio/audioEngine'
import { postToTikTok, postToInstagram } from '@/lib/export/social'
import type { ScoredResult } from '@/lib/physics/scorer'
import type { SimConfig } from '@/lib/physics/engine'

type PartialConfig = Omit<SimConfig, 'seed'>

const DEFAULT_CONFIG: PartialConfig = {
  simType: 'circle-spikes',
  duration: 60,
  gravity: 300,
  restitution: 0.85,
  evolveVariant: 'grow',
}

export default function CreatePage() {
  const [config, setConfig] = useState<PartialConfig>(DEFAULT_CONFIG)
  const [result, setResult] = useState<ScoredResult | null>(null)
  const [audioFile, setAudioFile] = useState<File | null>(null)
  const [audioEngine, setAudioEngine] = useState<AudioEngine | null>(null)
  const [progress, setProgress] = useState({ batch: 0, count: 0, bestScore: 0, total: 100, isRunning: false })
  const [isExporting, setIsExporting] = useState(false)

  const audioEngineRef = useRef<AudioEngine | null>(null)

  // Dispose audio engine on unmount
  useEffect(() => {
    return () => {
      audioEngineRef.current?.dispose()
    }
  }, [])

  const handleGenerate = useCallback(async () => {
    setProgress({ batch: 0, count: 0, bestScore: 0, total: 100, isRunning: true })
    setResult(null)

    try {
      const best = await findBestSim(config, (batch, count, bestScore) => {
        setProgress(p => ({ ...p, batch, count, bestScore, total: (batch + 1) * 20 }))
      })

      setProgress(p => ({ ...p, isRunning: false, bestScore: best.score }))
      setResult(best)
    } catch {
      setProgress(p => ({ ...p, isRunning: false }))
    }
  }, [config])

  const handleAudioFile = useCallback(async (file: File) => {
    // Dispose previous engine
    audioEngineRef.current?.dispose()

    setAudioFile(file)
    const engine = new AudioEngine()
    try {
      await engine.loadFile(file)
      audioEngineRef.current = engine
      setAudioEngine(engine)
    } catch {
      engine.dispose()
    }
  }, [])

  const handleDownload = useCallback(async () => {
    if (!result || !audioFile) return
    setIsExporting(true)

    try {
      const formData = new FormData()
      formData.append('seed', String(result.seed))
      formData.append('simType', result.config.simType)
      formData.append('duration', String(result.config.duration))
      formData.append('gravity', String(result.config.gravity))
      formData.append('restitution', String(result.config.restitution))
      if (result.config.evolveVariant) {
        formData.append('evolveVariant', result.config.evolveVariant)
      }
      formData.append('resolution', '720x1280')
      formData.append('audio', audioFile)
      formData.append('collisionTimes', JSON.stringify(result.events.map(e => e.time)))

      const res = await fetch('/api/render', { method: 'POST', body: formData })
      if (res.ok) {
        const blob = await res.blob()
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `bouncesync-${Date.now()}.mp4`
        a.click()
        URL.revokeObjectURL(url)
      }
    } finally {
      setIsExporting(false)
    }
  }, [result, audioFile])

  const handlePost = useCallback(async (platform: 'tiktok' | 'instagram') => {
    if (!result || !audioFile) return

    try {
      // Get the video blob from rendering
      const formData = new FormData()
      formData.append('seed', String(result.seed))
      formData.append('simType', result.config.simType)
      formData.append('duration', String(result.config.duration))
      formData.append('gravity', String(result.config.gravity))
      formData.append('restitution', String(result.config.restitution))
      if (result.config.evolveVariant) {
        formData.append('evolveVariant', result.config.evolveVariant)
      }
      formData.append('resolution', '720x1280')
      formData.append('audio', audioFile)
      formData.append('collisionTimes', JSON.stringify(result.events.map(e => e.time)))

      setIsExporting(true)
      const res = await fetch('/api/render', { method: 'POST', body: formData })
      if (!res.ok) {
        throw new Error('Failed to render video')
      }

      const videoBlob = await res.blob()

      // Post to platform
      if (platform === 'tiktok') {
        const accessToken = prompt('Enter TikTok access token:')
        if (!accessToken) return
        await postToTikTok(videoBlob, accessToken)
        alert('TikTok post submitted!')
      } else if (platform === 'instagram') {
        const accessToken = prompt('Enter Instagram access token:')
        if (!accessToken) return
        const igUserId = prompt('Enter Instagram user ID:')
        if (!igUserId) return
        await postToInstagram(videoBlob, accessToken, igUserId)
        alert('Instagram post submitted!')
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err)
      alert(`Posting failed: ${message}`)
    } finally {
      setIsExporting(false)
    }
  }, [result, audioFile])

  return (
    <main className="min-h-screen bg-zinc-950 p-4">
      <div className="max-w-5xl mx-auto">
        <h1 className="text-white text-2xl font-bold mb-6">BounceSync</h1>
        <div className="flex flex-col md:flex-row gap-6">

          {/* Left: config panel */}
          <div className="flex flex-col gap-4 md:w-[280px] shrink-0">
            <ConfigPanel
              config={config}
              onChange={setConfig}
              onAudioFile={handleAudioFile}
              audioLoaded={audioEngine?.loaded ?? false}
            />
            <button
              onClick={handleGenerate}
              disabled={progress.isRunning}
              className="w-full py-3 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white font-semibold transition-colors"
            >
              {progress.isRunning ? 'Searching...' : '▶ Generate'}
            </button>
            <ScoreProgress
              batch={progress.batch}
              count={progress.count}
              bestScore={progress.bestScore}
              total={progress.total}
              isRunning={progress.isRunning}
            />
            <ExportControls
              result={result}
              audioFile={audioFile}
              isExporting={isExporting}
              onDownload={handleDownload}
              onPost={handlePost}
            />
          </div>

          {/* Right: preview canvas */}
          <div className="flex-1 flex items-start justify-center">
            {result ? (
              <SimCanvas result={result} audioEngine={audioEngine} />
            ) : (
              <div className="flex items-center justify-center w-full aspect-[9/16] max-h-[70vh] rounded-xl border border-zinc-800 bg-zinc-950">
                <p className="text-zinc-600 text-sm">Press Generate to find the best run</p>
              </div>
            )}
          </div>

        </div>
      </div>
    </main>
  )
}
