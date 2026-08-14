export class AudioEngine {
  private ctx: AudioContext | null = null
  private buffer: AudioBuffer | null = null
  private source: AudioBufferSourceNode | null = null
  private gainNode: GainNode | null = null
  private startTime = 0
  private isLoaded = false

  async loadFile(file: File): Promise<void> {
    this.ctx = new AudioContext()
    const arrayBuffer = await file.arrayBuffer()
    this.buffer = await this.ctx.decodeAudioData(arrayBuffer)
    this.isLoaded = true
  }

  start() {
    if (!this.ctx || !this.buffer) return

    this.gainNode = this.ctx.createGain()
    this.gainNode.gain.setValueAtTime(0, this.ctx.currentTime)
    this.gainNode.connect(this.ctx.destination)

    this.source = this.ctx.createBufferSource()
    this.source.buffer = this.buffer
    this.source.loop = true
    this.source.connect(this.gainNode)
    this.source.start()
    this.startTime = this.ctx.currentTime
  }

  onCollision() {
    if (!this.ctx || !this.gainNode) return
    const now = this.ctx.currentTime
    // Ramp up over ~5ms, hold for 150ms, ramp down over ~10ms
    this.gainNode.gain.cancelScheduledValues(now)
    this.gainNode.gain.setValueAtTime(0, now)
    this.gainNode.gain.linearRampToValueAtTime(1, now + 0.005)
    this.gainNode.gain.setValueAtTime(1, now + 0.15)
    this.gainNode.gain.linearRampToValueAtTime(0, now + 0.16)
  }

  dispose() {
    this.source?.stop()
    this.ctx?.close()
    this.ctx = null
    this.source = null
    this.gainNode = null
    this.buffer = null
    this.isLoaded = false
  }

  get loaded() { return this.isLoaded }
}
