import { NextRequest, NextResponse } from 'next/server'
import * as fs from 'fs'
import * as os from 'os'
import * as path from 'path'
import { renderToFrames } from '@/lib/renderer/serverRenderer'
import { assembleVideo } from '@/lib/export/ffmpeg'
import { runCircleSpikes } from '@/lib/physics/sims/circleSpikes'
import { runSpiralEscape } from '@/lib/physics/sims/spiralEscape'
import { runMultiBall } from '@/lib/physics/sims/multiBall'
import { scoreSim } from '@/lib/physics/scorer'
import type { SimConfig } from '@/lib/physics/engine'

export const maxDuration = 120 // Vercel: allow up to 2min for render

export async function POST(request: NextRequest) {
  const form = await request.formData()

  const seed = Number(form.get('seed'))
  const simType = form.get('simType') as SimConfig['simType']
  const duration = Number(form.get('duration'))
  const gravity = Number(form.get('gravity'))
  const restitution = Number(form.get('restitution'))
  const evolveVariant = (form.get('evolveVariant') as SimConfig['evolveVariant']) || undefined
  const resolution = (form.get('resolution') as string) || '720x1280'
  const collisionTimes: number[] = JSON.parse((form.get('collisionTimes') as string) || '[]')
  const audioFile = form.get('audio') as File | null

  const [width, height] = resolution.split('x').map(Number)
  const fps = 60

  // Save audio to temp file if present
  let audioPath = ''
  if (audioFile && audioFile.size > 0) {
    const audioBytes = await audioFile.arrayBuffer()
    const ext = audioFile.name.split('.').pop() ?? 'mp3'
    audioPath = path.join(os.tmpdir(), `audio-${Date.now()}.${ext}`)
    fs.writeFileSync(audioPath, Buffer.from(audioBytes))
  }

  const config: SimConfig = { seed, simType, duration, gravity, restitution, evolveVariant }

  // Replay the winning sim deterministically
  let result
  switch (simType) {
    case 'circle-spikes': result = runCircleSpikes(config); break
    case 'spiral':        result = runSpiralEscape(config); break
    case 'multi-ball':    result = runMultiBall(config); break
    default: return NextResponse.json({ error: 'Unknown sim type' }, { status: 400 })
  }

  const score = scoreSim(result.events, result.finalState, config)
  const scored = { ...result, seed, score, config }

  let framesDir = ''
  let videoPath = ''

  try {
    // Render frames and assemble video
    framesDir = await renderToFrames(scored, width, height, fps)
    videoPath = await assembleVideo(framesDir, audioPath, collisionTimes, duration, fps)

    // Stream MP4 back
    const videoBytes = fs.readFileSync(/*turbopackIgnore: true*/ videoPath)

    return new NextResponse(videoBytes, {
      headers: {
        'Content-Type': 'video/mp4',
        'Content-Disposition': `attachment; filename="bouncesync.mp4"`,
      },
    })
  } finally {
    // Clean up temp files
    if (framesDir) {
      try { fs.rmSync(framesDir, { recursive: true, force: true }) } catch { /* ignore */ }
    }
    if (audioPath) {
      try { fs.unlinkSync(audioPath) } catch { /* ignore */ }
    }
    if (videoPath) {
      try { fs.unlinkSync(videoPath) } catch { /* ignore */ }
    }
  }
}
