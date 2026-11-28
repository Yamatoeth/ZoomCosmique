import { clamp, MAX_L } from '../core/scaleMath'
import { worldIndex } from '../core/worlds'

export type SoundMode = 'mute' | 'ambient' | 'effects'

const profiles = [
  { root: 110, cutoff: 990, wind: 500, noise: .075, reverb: .33, space: .28, voice: .12 },
  { root: 98, cutoff: 1250, wind: 390, noise: .21, reverb: .24, space: .2, voice: .18 },
  { root: 49, cutoff: 740, wind: 680, noise: .085, reverb: .54, space: .54, voice: .17 },
  { root: 36.71, cutoff: 370, wind: 265, noise: .06, reverb: .88, space: .46, voice: .15 },
  { root: 55, cutoff: 1050, wind: 720, noise: .024, reverb: .12, space: 0, voice: .002 },
] as const
const soundWorld = (L: number) => [4, 0, 1, 2, 2, 3, 3][worldIndex(L)]!
const NOTE_MIN_L = -19
const pentatonic = [0, 2, 4, 7, 9]
const NOTE_INTERVAL = .28

type Ambience = { mix: GainNode; noise: GainNode }

/** One generated mix shared by the world ambiences and the optional effects. */
export class AmbientAudio {
  private context: AudioContext | null = null
  private mode: SoundMode = 'mute'
  private suspendTimer = 0
  private master!: GainNode
  private ambience!: GainNode
  private effects!: GainNode
  private tracks: Ambience[] = []
  private currentWorld = -1
  private lastNote = -Infinity
  private nextTexture = 0

  private build(ctx: AudioContext) {
    this.master = ctx.createGain()
    this.master.gain.value = 0
    const compressor = ctx.createDynamicsCompressor()
    compressor.threshold.value = -16
    compressor.knee.value = 9
    compressor.ratio.value = 4
    this.master.connect(compressor).connect(ctx.destination)

    this.ambience = ctx.createGain()
    this.ambience.gain.value = 1
    this.ambience.connect(this.master)
    this.effects = ctx.createGain()
    this.effects.connect(this.master)

    const short = ctx.createConvolver(), long = ctx.createConvolver()
    short.buffer = this.impulse(ctx, 2.6)
    long.buffer = this.impulse(ctx, 8)
    short.connect(this.ambience)
    long.connect(this.ambience)

    const noise = ctx.createBufferSource()
    noise.buffer = this.pinkNoise(ctx, 4)
    noise.loop = true

    this.tracks = profiles.map((profile, index) => {
      const filter = ctx.createBiquadFilter()
      filter.type = 'lowpass'
      filter.Q.value = .35
      filter.frequency.value = profile.cutoff
      const mix = ctx.createGain()
      const send = ctx.createGain()
      mix.gain.value = 0
      send.gain.value = profile.reverb
      filter.connect(mix).connect(this.ambience)
      mix.connect(send).connect(index === 3 ? long : short)

      // A root, fifth and octave tremble at slightly different rates.
      for (const [ratio, detune, level] of [[1, -4, 1], [1.5, 5, .42], [2, 3, .32]] as const) {
        const osc = ctx.createOscillator()
        osc.frequency.value = profile.root * ratio
        osc.detune.value = detune
        const gain = ctx.createGain()
        gain.gain.value = level * profile.voice
        const lfo = ctx.createOscillator()
        lfo.frequency.value = .04 + .06 * ratio
        const depth = ctx.createGain()
        depth.gain.value = gain.gain.value * profile.space
        lfo.connect(depth).connect(gain.gain)
        osc.connect(gain).connect(filter)
        osc.start()
        lfo.start()
      }
      const wind = ctx.createBiquadFilter()
      wind.type = 'bandpass'
      wind.frequency.value = profile.wind
      wind.Q.value = index === 0 ? 2.5 : .55
      const noiseLevel = ctx.createGain()
      noiseLevel.gain.value = profile.noise
      noise.connect(wind).connect(noiseLevel).connect(filter)
      return { mix, noise: noiseLevel }
    })
    noise.start()
  }

  private impulse(ctx: AudioContext, seconds: number) {
    const length = Math.round(ctx.sampleRate * seconds)
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate)
    for (let channel = 0; channel < 2; channel++) {
      const data = buffer.getChannelData(channel)
      for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 3
    }
    return buffer
  }

  private pinkNoise(ctx: AudioContext, seconds: number) {
    const length = Math.round(ctx.sampleRate * seconds)
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    let b0 = 0, b1 = 0, b2 = 0
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1
      b0 = .99765 * b0 + white * .099046
      b1 = .963 * b1 + white * .2965164
      b2 = .57 * b2 + white * 1.0526913
      const taper = Math.min(1, i / 512, (length - 1 - i) / 512)
      data[i] = (b0 + b1 + b2 + white * .1848) * .18 * taper
    }
    return buffer
  }

  /** Call from the sound control's user gesture. */
  async setMode(mode: SoundMode, L: number) {
    this.mode = mode
    window.clearTimeout(this.suspendTimer)
    if (mode === 'mute') {
      if (!this.context) return
      this.master.gain.setTargetAtTime(0, this.context.currentTime, .12)
      this.suspendTimer = window.setTimeout(() => {
        if (this.mode === 'mute') void this.context?.suspend().catch(() => undefined)
      }, 750)
      return
    }

    try {
      if (!this.context) {
        const ctx = new AudioContext()
        this.build(ctx)
        this.context = ctx
      }
      this.followWorld(soundWorld(L))
      await this.context.resume()
      if (this.mode !== 'mute') this.master.gain.setTargetAtTime(.45, this.context.currentTime, .24)
    } catch {
      if (this.mode === mode) this.mode = 'mute'
      throw new Error('Le son est indisponible sur cet appareil.')
    }
  }

  private followWorld(world: number) {
    if (this.currentWorld === world) return
    const now = this.context!.currentTime
    this.tracks.forEach(({ mix }, i) => {
      if (this.currentWorld < 0) mix.gain.setValueAtTime(Number(world === i), now)
      else mix.gain.setTargetAtTime(Number(world === i), now, 1.55)
    })
    this.currentWorld = world
  }


  update(L: number, speed: number) {
    const ctx = this.context
    if (ctx?.state !== 'running' || this.mode === 'mute') return
    const world = soundWorld(L)
    this.followWorld(world)
    const track = this.tracks[world]!, profile = profiles[world]!
    const rush = world === 4 ? .008 : .12
    track.noise.gain.setTargetAtTime(profile.noise + rush * clamp(speed / 2, 0, 1), ctx.currentTime, .32)
    if (ctx.currentTime < this.nextTexture) return
    this.nextTexture = ctx.currentTime + .75 + Math.random() * 1.5
    if (world === 0) {
      const bubble = 250 + Math.random() * 270
      this.tone(track.mix, bubble, bubble * 1.85, .042, .19, .02)
      this.tone(track.mix, bubble * 2.2, bubble * 1.7, .012, .047, .008)
    }
    if (world === 2) {
      const shimmer = 392 * 2 ** (pentatonic[Math.floor(Math.random() * pentatonic.length)]! / 12)
      this.tone(track.mix, shimmer, shimmer, .023, 1.15, .21)
    }
  }

  landmark(logSize: number, speed: number) {
    const ctx = this.context
    if (this.mode !== 'effects' || ctx?.state !== 'running' || ctx.currentTime - this.lastNote < NOTE_INTERVAL) return false
    this.lastNote = ctx.currentTime
    const step = logSize < NOTE_MIN_L
      ? 14 - Math.round((NOTE_MIN_L - logSize) / 2.5)
      : Math.round(clamp(1 - (logSize - NOTE_MIN_L) / (MAX_L - NOTE_MIN_L), 0, 1) * 20)
    const semitones = Math.floor(step / 5) * 12 + pentatonic[step % 5]!
    const f = 98 * 2 ** (semitones / 12)
    const level = (logSize < NOTE_MIN_L ? .04 : .13) / (1 + speed * .9)
    this.tone(this.effects, f, f, level, .57, .024)
    this.tone(this.effects, f * 2, f * 2, level * .3, .36, .017)
    return true
  }

  card(open: boolean) {
    if (this.mode !== 'effects' || this.context?.state !== 'running') return
    this.tone(this.effects, open ? 690 : 510, open ? 850 : 390, .082, .08, .009)
  }

  private tone(output: AudioNode, from: number, to: number, level: number, length: number, attack: number) {
    const ctx = this.context!, time = ctx.currentTime
    const osc = ctx.createOscillator(), gain = ctx.createGain()
    osc.frequency.setValueAtTime(from, time)
    osc.frequency.exponentialRampToValueAtTime(to, time + length * .65)
    gain.gain.setValueAtTime(.00001, time)
    gain.gain.exponentialRampToValueAtTime(level, time + attack)
    gain.gain.exponentialRampToValueAtTime(.00001, time + length)
    osc.connect(gain).connect(output)
    osc.start(time)
    osc.stop(time + length + .004)
    osc.onended = () => { osc.disconnect(); gain.disconnect() }
  }
}

export const ambient = new AmbientAudio()
