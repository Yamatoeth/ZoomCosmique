import { useEffect, useRef, useState } from 'react'
import { ambient, type SoundMode } from '../audio/ambient'
import { objects } from '../data/objects'
import { tourStops } from '../data/tour'
import { useScaleStore } from '../state/useScaleStore'
import type { useNarration } from './useNarration'

const modes = [
  ['mute', 'Muted'],
  ['ambient', 'Ambient sound'],
  ['effects', 'Ambient sound + effects'],
] as const

const landmarks = objects.map(object => ({ id: object.id, logSize: Math.log10(object.sizeMeters) }))

function useSound(mode: SoundMode) {
  useEffect(() => {
    if (mode === 'mute') return
    const store = useScaleStore.getState
    let frame = 0, last = performance.now(), lastL = store().L, speed = 0
    let subject: typeof landmarks[number] | undefined
    let candidate: typeof subject, candidateSince = 0
    const unsubscribe = useScaleStore.subscribe((state, previous) => {
      if (state.selected !== previous.selected) ambient.card(state.selected !== null)
    })

    function tick(time: number) {
      const dt = Math.max(.001, (time - last) / 1000)
      const { L, sliderJump: jump, visit, touring, tourIndex, selected } = store()
      const sliderJump = jump || Boolean(visit)
      speed += (Math.abs(L - lastL) / dt - speed) * Math.min(1, dt * 5)
      ambient.update(L, speed)

      if (mode === 'effects') {
        const stop = touring ? tourStops[tourIndex] : undefined
        const held = stop?.id === selected && Math.abs(L - stop.scale) < .06
        const next = held ? landmarks.find(item => item.id === selected)! : landmarks.reduce((best, item) =>
          Math.abs(item.logSize - L) < Math.abs(best.logSize - L) ? item : best)
        if (!subject || sliderJump) {
          subject = next
          candidate = undefined
        } else if (next === subject) {
          candidate = undefined
        } else if (next !== candidate) {
          candidate = next
          candidateSince = time
        } else if (time - candidateSince >= 75 && ambient.landmark(next.logSize, speed)) {
          subject = next
          candidate = undefined
        }
      }
      last = time
      lastL = L
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(frame); unsubscribe() }
  }, [mode])
}

type NarrationSettings = Pick<ReturnType<typeof useNarration>, 'freeCaptions' | 'toggleFreeCaptions'>

export function SoundToggle({ narration }: { narration: NarrationSettings }) {
  const [mode, setMode] = useState<SoundMode>('mute')
  const [error, setError] = useState('')
  const dialog = useRef<HTMLDialogElement>(null)
  const change = useRef(0)
  useSound(mode)

  const choose = (next: SoundMode) => {
    const request = ++change.current
    setMode(next)
    setError('')
    void ambient.setMode(next, useScaleStore.getState().L).catch((reason: Error) => {
      if (request !== change.current) return
      setMode('mute')
      setError(reason.message)
    })
  }
  const modeLabel = modes.find(([key]) => key === mode)![1]
  return <>
    <button type="button" className="mode sound" aria-haspopup="dialog" aria-label={`Sound · ${modeLabel}`}
      onClick={() => dialog.current?.showModal()}>
      <span aria-hidden="true">♪ {mode === 'mute' ? 'Muted' : 'Sound'}</span>
    </button>
    <dialog className="credits sound-settings" ref={dialog} aria-labelledby="sound-title">
      <h2 id="sound-title">Sound</h2>
      <fieldset>
        <legend className="caption">Sound mode</legend>
        {modes.map(([key, label]) => <label key={key}>
          <input name="sound-mode" type="radio" checked={mode === key} onChange={() => choose(key)} />{label}
        </label>)}
      </fieldset>
      <label className="free-caption-setting">
        <input type="checkbox" checked={narration.freeCaptions} onChange={narration.toggleFreeCaptions} />
        Show transition captions during free exploration
      </label>
      {error && <p role="status">{error}</p>}
      <form method="dialog"><button className="mode">Close</button></form>
    </dialog>
  </>
}
