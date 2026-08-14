import ffmpeg from 'fluent-ffmpeg'
import ffmpegInstaller from '@ffmpeg-installer/ffmpeg'
import * as fs from 'fs'
import * as path from 'path'
import * as os from 'os'

ffmpeg.setFfmpegPath(ffmpegInstaller.path)

// Build ffmpeg volume filter: silent except for ~150ms windows at each collision.
// Uses volume=eval=frame with between(t,a,b) expressions — the only correct ffmpeg
// syntax for multi-window gating. The t/v keyframe format is NOT supported here.
function buildAudioFilter(collisionTimes: number[]): string {
  if (collisionTimes.length === 0) return 'volume=0'

  const conditions = collisionTimes
    .map(t => `between(t,${t.toFixed(3)},${(t + 0.15).toFixed(3)})`)
    .join('+')

  return `volume=eval=frame:volume='min(1,${conditions})'`
}

export function assembleVideo(
  framesDir: string,
  audioPath: string,
  collisionTimes: number[],
  duration: number,
  fps: number,
): Promise<string> {
  const outputPath = path.join(os.tmpdir(), `bouncesync-${Date.now()}.mp4`)
  const audioFilter = buildAudioFilter(collisionTimes)

  return new Promise((resolve, reject) => {
    const hasAudio = audioPath && fs.existsSync(audioPath)

    const cmd = ffmpeg()
      .input(path.join(framesDir, 'frame%06d.png'))
      .inputFPS(fps)

    if (hasAudio) {
      cmd
        .input(audioPath)
        .audioFilter(audioFilter)
    }

    cmd
      .videoCodec('libx264')
      .outputOptions([
        '-pix_fmt yuv420p',
        '-preset fast',
        '-crf 23',
        `-t ${duration}`,
        ...(hasAudio ? [] : ['-an']),
      ])
      .output(outputPath)
      .on('end', () => resolve(outputPath))
      .on('error', reject)
      .run()
  })
}
