'use client'
import type { SimConfig } from '@/lib/physics/engine'

type PartialConfig = Omit<SimConfig, 'seed'>

interface Props {
  config: PartialConfig
  onChange: (config: PartialConfig) => void
  onAudioFile: (file: File) => void
  audioLoaded: boolean
}

export function ConfigPanel({ config, onChange, onAudioFile, audioLoaded }: Props) {
  return (
    <div className="flex flex-col gap-5 p-4 bg-zinc-900 rounded-xl border border-zinc-800">
      <h2 className="text-white font-semibold text-sm uppercase tracking-widest">Configure</h2>

      {/* Sim type */}
      <div className="flex flex-col gap-2">
        <label className="text-zinc-400 text-xs">Simulation Type</label>
        {(['circle-spikes', 'spiral', 'multi-ball'] as const).map(type => (
          <label key={type} className="flex items-center gap-2 cursor-pointer">
            <input
              type="radio"
              name="simType"
              value={type}
              checked={config.simType === type}
              onChange={() => onChange({ ...config, simType: type })}
              className="accent-purple-500"
            />
            <span className="text-white text-sm capitalize">{type.replace('-', ' ')}</span>
          </label>
        ))}
      </div>

      {/* Evolve variant (circle-spikes only) */}
      {config.simType === 'circle-spikes' && (
        <div className="flex flex-col gap-2">
          <label className="text-zinc-400 text-xs">Evolve Mechanic</label>
          {(['grow', 'double'] as const).map(v => (
            <label key={v} className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                name="evolve"
                value={v}
                checked={config.evolveVariant === v}
                onChange={() => onChange({ ...config, evolveVariant: v })}
                className="accent-purple-500"
              />
              <span className="text-white text-sm capitalize">{v}</span>
            </label>
          ))}
        </div>
      )}

      {/* Duration */}
      <div className="flex flex-col gap-1">
        <label className="text-zinc-400 text-xs">Duration: {config.duration}s</label>
        <input
          type="range" min={30} max={120} step={5}
          value={config.duration}
          onChange={e => onChange({ ...config, duration: Number(e.target.value) })}
          className="accent-purple-500"
        />
      </div>

      {/* Audio upload */}
      <div className="flex flex-col gap-2">
        <label className="text-zinc-400 text-xs">Audio Track</label>
        <label className="flex items-center gap-2 px-3 py-2 bg-zinc-800 rounded-lg border border-zinc-700 cursor-pointer hover:border-purple-500 transition-colors">
          <span className="text-white text-sm">{audioLoaded ? '✓ Track loaded' : 'Upload MP3 / WAV'}</span>
          <input
            type="file"
            accept="audio/*"
            className="hidden"
            onChange={e => { if (e.target.files?.[0]) onAudioFile(e.target.files[0]) }}
          />
        </label>
      </div>
    </div>
  )
}
