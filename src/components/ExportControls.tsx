'use client'
import type { ScoredResult } from '@/lib/physics/scorer'

interface Props {
  result: ScoredResult | null
  audioFile: File | null
  isExporting: boolean
  onDownload: () => void
  onPost: (platform: 'tiktok' | 'instagram') => void
}

export function ExportControls({ result, audioFile, isExporting, onDownload, onPost }: Props) {
  if (!result) return null

  const ready = !!audioFile
  const label = isExporting ? 'Rendering...' : '⬇ Download MP4'

  return (
    <div className="flex flex-col gap-2">
      {!audioFile && (
        <p className="text-zinc-500 text-xs text-center">Upload an audio track to export</p>
      )}
      <button
        onClick={onDownload}
        disabled={!ready || isExporting}
        className="w-full py-2.5 rounded-lg bg-purple-600 hover:bg-purple-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-medium text-sm transition-colors"
      >
        {label}
      </button>
      <div className="flex gap-2">
        <button
          onClick={() => onPost('tiktok')}
          disabled={!ready || isExporting}
          className="flex-1 py-2.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm transition-colors"
        >
          ↑ TikTok
        </button>
        <button
          onClick={() => onPost('instagram')}
          disabled={!ready || isExporting}
          className="flex-1 py-2.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm transition-colors"
        >
          ↑ Instagram
        </button>
      </div>
    </div>
  )
}
