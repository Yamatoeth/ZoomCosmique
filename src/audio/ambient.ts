import { clamp, MAX_L } from '../core/scaleMath'
import { worldIndex, worlds } from '../core/worlds'

export type SoundMode = 'mute' | 'ambient' | 'effects'

// A slow pad of soft chords, never below 110 Hz, so nothing drones or hums.
// Every chord stays in D major: overlapping chords and chimes are always consonant.
const D3 = 146.83
const hz = (semitones: number) => D3 * 2 ** (semitones / 12)
const progression = [
  [0, 7, 14, 16, 21], // D6/9
  [-3, 4, 9, 12, 14], // Bm7(11)
  [5, 12, 16, 19, 21], // Gmaj9
  [7, 14, 16, 19, 23], // A6sus2
] as const
const pentatonic = [0, 2, 4, 7, 9]
const NOTE_MIN_L = -19

/** One mood per world in `worlds`, from beyond measurement to the whole universe. */
interface Mood {
  /** Semitones added to the chords: octaves only, so the key never changes. */
  transpose: number
  /** Low-pass on the pad: lower is darker. */
  cutoff: number
  level: number
  /** Seconds between chords: the further out, the slower. */
  chord: number
  reverb: number
  /** Soft air under the pad. */
  air: number
  /** Seconds between two chimes, and their octave above D3. */
  chimes: readonly [min: number, max: number]
  chimeOctave: number
}
const moods: readonly Mood[] = [
  { transpose: 12, cutoff: 2600, level: .45, chord: 15, reverb: .85, air: .002, chimes: [5, 10], chimeOctave: 2 },
  { transpose: 12, cutoff: 2300, level: .55, chord: 10, reverb: .6, air: .004, chimes: [2, 4.5], chimeOctave: 2 },
  { transpose: 0, cutoff: 1900, level: .7, chord: 9, reverb: .35, air: .012, chimes: [6, 12], chimeOctave: 1 },
  { transpose: 0, cutoff: 1600, level: .65, chord: 11, reverb: .55, air: .004, chimes: [3.5, 7], chimeOctave: 2 },
  { transpose: 0, cutoff: 1350, level: .65, chord: 12, reverb: .65, air: .003, chimes: [3, 6.5], chimeOctave: 2 },
  { transpose: 0, cutoff: 1100, level: .7, chord: 14, reverb: .8, air: .003, chimes: [4.5, 9], chimeOctave: 1 },
  { transpose: 0, cutoff: 900, level: .7, chord: 16, reverb: .9, air: .002, chimes: [6, 12], chimeOctave: 1 },
]
if (moods.length !== worlds.length) throw new Error('One sound mood per world')

const LOWEST = 110
/** A new world brings the next chord early, but never sooner than this after the last one. */
const MIN_CHORD_GAP = 5
const NOTE_INTERVAL = .28
/** Overall level: a quiet background, about -26 LUFS at full system volume. */
const MASTER = .3

/** One generated mix shared by the world ambiences and the optional effects. */
export class AmbientAudio {
  private context: AudioContext | null = null
  private mode: SoundMode = 'mute'
  private suspendTimer = 0
  private pumpTimer = 0
  private master!: GainNode
  private pad!: GainNode
  private padTone!: BiquadFilterNode
  private reverbSend!: GainNode
  private air!: GainNode
  private whoosh!: GainNode
  private whooshTone!: BiquadFilterNode
  private effects!: GainNode
  private chimes!: GainNode
  private wave!: PeriodicWave
  private world = -1
  private chordIndex = 0
  private lastChord = -Infinity
  private nextChord = 0
  private nextChime = 0
  private lastNote = -Infinity

  private build(ctx: AudioContext) {
    // Gentle bus: rumble removed, a soft compressor only to catch peaks.
    const highpass = ctx.createBiquadFilter()
    highpass.type = 'highpass'
    highpass.frequency.value = 90
    const compressor = ctx.createDynamicsCompressor()
    compressor.threshold.value = -20
    compressor.knee.value = 12
    compressor.ratio.value = 2.5
    this.master = ctx.createGain()
    this.master.gain.value = 0
    this.master.connect(highpass).connect(compressor).connect(ctx.destination)

    const reverb = ctx.createConvolver()
    reverb.buffer = this.impulse(ctx, 5.5)
    const reverbIn = ctx.createBiquadFilter()
    reverbIn.type = 'highpass'
    reverbIn.frequency.value = 250
    const reverbOut = ctx.createGain()
    reverbOut.gain.value = .9
    reverbIn.connect(reverb).connect(reverbOut).connect(this.master)

    // A warm, flute-like timbre: a few soft harmonics.
    this.wave = ctx.createPeriodicWave(new Float32Array([0, 0, 0, 0, 0]), new Float32Array([0, 1, .22, .07, .02]))
    const pad = ctx.createGain()
    this.padTone = ctx.createBiquadFilter()
    this.padTone.type = 'lowpass'
    this.padTone.Q.value = .5
    this.padTone.frequency.value = 1800
    this.reverbSend = ctx.createGain()
    pad.connect(this.padTone).connect(this.master)
    this.padTone.connect(this.reverbSend).connect(reverbIn)
    this.pad = pad

    this.chimes = ctx.createGain()
    this.chimes.gain.value = 1
    const chimeSend = ctx.createGain()
    chimeSend.gain.value = 1.1
    this.chimes.connect(this.master)
    this.chimes.connect(chimeSend).connect(reverbIn)

    this.effects = ctx.createGain()
    const effectSend = ctx.createGain()
    effectSend.gain.value = .7
    this.effects.connect(this.master)
    this.effects.connect(effectSend).connect(reverbIn)

    // Soft air under the pad, and a whoosh that rises with the zoom speed.
    const noise = ctx.createBufferSource()
    noise.buffer = this.pinkNoise(ctx, 6)
    noise.loop = true
    const airTone = ctx.createBiquadFilter()
    airTone.type = 'bandpass'
    airTone.frequency.value = 900
    airTone.Q.value = .4
    this.air = ctx.createGain()
    this.air.gain.value = 0
    noise.connect(airTone).connect(this.air).connect(this.master)
    this.whooshTone = ctx.createBiquadFilter()
    this.whooshTone.type = 'bandpass'
    this.whooshTone.frequency.value = 600
    this.whooshTone.Q.value = .7
    this.whoosh = ctx.createGain()
    this.whoosh.gain.value = 0
    noise.connect(this.whooshTone).connect(this.whoosh).connect(this.master)
    this.whoosh.connect(reverbIn)
    noise.start()
  }

  /** Smooth stereo tail: darkened noise with an exponential decay. */
  private impulse(ctx: AudioContext, seconds: number) {
    const length = Math.round(ctx.sampleRate * seconds)
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate)
    for (let channel = 0; channel < 2; channel++) {
      const data = buffer.getChannelData(channel)
      let smooth = 0
      for (let i = 0; i < length; i++) {
        const t = i / length
        smooth += ((Math.random() * 2 - 1) - smooth) * (.5 - .42 * t)
        data[i] = smooth * Math.exp(-5 * t) * Math.min(1, i / (ctx.sampleRate * .012))
      }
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
      window.clearInterval(this.pumpTimer)
      this.master.gain.setTargetAtTime(0, this.context.currentTime, .25)
      this.suspendTimer = window.setTimeout(() => {
        if (this.mode === 'mute') void this.context?.suspend().catch(() => undefined)
      }, 1500)
      return
    }

    try {
      if (!this.context) {
        const ctx = new AudioContext()
        this.build(ctx)
        this.context = ctx
      }
      await this.context.resume()
      this.follow(worldIndex(L))
      window.clearInterval(this.pumpTimer)
      // Chords are scheduled on a timer, so the music goes on when frames stop (hidden tab).
      this.pumpTimer = window.setInterval(this.pump, 250)
      this.pump()
      if (this.mode !== 'mute') this.master.gain.setTargetAtTime(MASTER, this.context.currentTime, .8)
    } catch {
      if (this.mode === mode) this.mode = 'mute'
      throw new Error('Le son est indisponible sur cet appareil.')
    }
  }

  private follow(world: number) {
    if (this.world === world) return
    const ctx = this.context!, now = ctx.currentTime, mood = moods[world]!
    const first = this.world < 0
    this.world = world
    const glide = first ? .01 : 1.2
    this.padTone.frequency.setTargetAtTime(mood.cutoff, now, glide)
    this.reverbSend.gain.setTargetAtTime(mood.reverb, now, glide)
    this.air.gain.setTargetAtTime(mood.air, now, glide)
    // A new world brings the next chord sooner. The current one fades on its own:
    // both are in the same key, so the overlap stays soft.
    this.nextChord = Math.min(this.nextChord, Math.max(now, this.lastChord + MIN_CHORD_GAP))
    this.nextChime = Math.min(this.nextChime, now + mood.chimes[0])
  }

  private pump = () => {
    const ctx = this.context
    if (!ctx || ctx.state !== 'running' || this.mode === 'mute' || this.world < 0) return
    const now = ctx.currentTime, mood = moods[this.world]!
    if (now + .3 >= this.nextChord) {
      const start = Math.max(now + .05, this.nextChord)
      this.chord(start, mood)
      this.lastChord = start
      this.nextChord = start + mood.chord
    }
    if (now >= this.nextChime) {
      const [min, max] = mood.chimes
      this.nextChime = now + min + Math.random() * (max - min)
      const semitones = mood.chimeOctave * 12 + pentatonic[Math.floor(Math.random() * pentatonic.length)]!
      this.bell(this.chimes, hz(semitones), .035 + Math.random() * .02, 3.5)
    }
  }

  private chord(start: number, mood: Mood) {
    const notes = progression[this.chordIndex++ % progression.length]!
    const attack = mood.chord * .45, hold = mood.chord * .35, release = mood.chord * .9
    for (const semitones of notes) {
      let f = hz(semitones + mood.transpose)
      while (f < LOWEST) f *= 2
      const level = mood.level * .1 * (.8 + Math.random() * .4)
      this.voice(f, start, attack, hold, release, level)
    }
  }

  private voice(f: number, start: number, attack: number, hold: number, release: number, level: number) {
    const ctx = this.context!
    const gain = ctx.createGain()
    const pan = ctx.createStereoPanner()
    pan.pan.value = Math.random() * 1.2 - .6
    gain.gain.setValueAtTime(0, start)
    gain.gain.linearRampToValueAtTime(level, start + attack)
    gain.gain.setValueAtTime(level, start + attack + hold)
    gain.gain.setTargetAtTime(0, start + attack + hold, release / 4)
    gain.connect(pan).connect(this.pad)
    const end = start + attack + hold + release + .1
    // One steady oscillator per note: detuned copies would beat every few seconds.
    const osc = ctx.createOscillator()
    osc.setPeriodicWave(this.wave)
    osc.frequency.value = f
    osc.connect(gain)
    osc.start(start)
    osc.stop(end)
    osc.onended = () => {
      osc.disconnect()
      gain.disconnect()
      pan.disconnect()
    }
  }

  update(L: number, speed: number) {
    const ctx = this.context
    if (ctx?.state !== 'running' || this.mode === 'mute') return
    this.follow(worldIndex(L))
    const rush = clamp(speed / 3, 0, 1)
    this.whoosh.gain.setTargetAtTime(rush * .03, ctx.currentTime, .35)
    this.whooshTone.frequency.setTargetAtTime(500 + 1600 * rush, ctx.currentTime, .35)
  }

  landmark(logSize: number, speed: number) {
    const ctx = this.context
    if (this.mode !== 'effects' || ctx?.state !== 'running' || ctx.currentTime - this.lastNote < NOTE_INTERVAL) return false
    this.lastNote = ctx.currentTime
    // Larger objects ring lower; the Planck scale rings softest.
    const step = logSize < NOTE_MIN_L
      ? 14 - Math.round((NOTE_MIN_L - logSize) / 2.5)
      : Math.round(clamp(1 - (logSize - NOTE_MIN_L) / (MAX_L - NOTE_MIN_L), 0, 1) * 20)
    const semitones = 12 + Math.floor(step / 5) * 12 + pentatonic[step % 5]!
    const level = (logSize < NOTE_MIN_L ? .02 : .05) / (1 + speed * .9)
    this.bell(this.effects, hz(Math.min(semitones, 36)), level, 1.6)
    return true
  }

  card(open: boolean) {
    if (this.mode !== 'effects' || this.context?.state !== 'running') return
    this.bell(this.effects, hz(open ? 31 : 28), .025, .7)
  }

  /** A soft bell: a few partials, a gentle attack and a long decay. */
  private bell(output: AudioNode, f: number, level: number, length: number) {
    const ctx = this.context!, time = ctx.currentTime
    const gain = ctx.createGain(), pan = ctx.createStereoPanner()
    pan.pan.value = Math.random() * 1.4 - .7
    gain.gain.setValueAtTime(.00001, time)
    gain.gain.exponentialRampToValueAtTime(level, time + .015)
    gain.gain.exponentialRampToValueAtTime(.00001, time + length)
    gain.connect(pan).connect(output)
    const partials = [[1, 1], [2, .28], [3.01, .08]] as const
    const oscillators = partials.map(([ratio, weight]) => {
      const osc = ctx.createOscillator(), partial = ctx.createGain()
      osc.frequency.value = f * ratio
      partial.gain.value = weight
      osc.connect(partial).connect(gain)
      osc.start(time)
      osc.stop(time + length + .02)
      return osc
    })
    oscillators[0]!.onended = () => {
      for (const osc of oscillators) osc.disconnect()
      gain.disconnect()
      pan.disconnect()
    }
  }
}

export const ambient = new AmbientAudio()
