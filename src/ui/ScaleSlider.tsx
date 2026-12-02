import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react'
import { MAX_L, MIN_L } from '../core/scaleMath'
import { scalePercent, worlds } from '../core/worlds'
import { objects } from '../data/objects'
import { frameScale, useScaleStore } from '../state/useScaleStore'

const ticks = Array.from({ length: Math.floor(MAX_L) - MIN_L + 1 }, (_, i) => MIN_L + i)
const landmarks = ['univers', 'voielactee', 'proxima-distance', 'terre', 'humain', 'globule', 'quark', 'planck'].map(id => ({
  name: objects.find(object => object.id === id)!.name,
  scale: frameScale(id)!,
}))
const bands = [...worlds].reverse().map((world, i) =>
  `${world.color} ${scalePercent(worlds[worlds.length - i]?.from ?? MAX_L)}% ${scalePercent(world.from)}%`
)

export function ScaleSlider() {
  const track = useRef<HTMLDivElement>(null)
  const [shown, setShown] = useState<number | null>(null)
  const L = useScaleStore(s => Math.round(s.L * 200) / 200)
  const jumpTo = useScaleStore(s => s.jumpTo)

  const fromPointer = (event: PointerEvent) => {
    const box = track.current!.getBoundingClientRect()
    setShown(null)
    jumpTo(MAX_L - (event.clientY - box.top) / box.height * (MAX_L - MIN_L))
  }
  const fromKey = (event: KeyboardEvent) => {
    const current = useScaleStore.getState().targetL
    const keys: Record<string, number> = {
      ArrowUp: current + .25, ArrowRight: current + .25, ArrowDown: current - .25, ArrowLeft: current - .25,
      PageUp: current + 2, PageDown: current - 2, Home: MIN_L, End: MAX_L,
    }
    const destination = keys[event.key]
    if (destination === undefined) return
    event.preventDefault()
    jumpTo(destination)
  }

  return <div className="scale-slider" data-hud-block>
    <div className="slider-input" ref={track} role="slider" tabIndex={0}
      aria-label="Scale" aria-orientation="vertical" aria-valuemin={MIN_L} aria-valuemax={MAX_L}
      aria-valuenow={L} aria-valuetext={`10 to the power of ${L.toLocaleString('en-US')} meters`}
      onKeyDown={fromKey}
      onPointerDown={event => { event.currentTarget.setPointerCapture(event.pointerId); fromPointer(event) }}
      onPointerMove={event => { if (event.currentTarget.hasPointerCapture(event.pointerId)) fromPointer(event) }}>
      <div className="slider-rail" style={{ background: `linear-gradient(to bottom, ${bands.join(', ')})` }} />
      {ticks.map(t => <span key={t} className={t % 4 ? 'slider-tick' : 'slider-tick major'} style={{ top: `${scalePercent(t)}%` }} />)}
      <div className="slider-thumb" style={{ top: `${scalePercent(L)}%` }} />
    </div>
    <div className="slider-landmarks" role="group" aria-label="Zoom landmarks" onBlur={event => {
      if (!event.currentTarget.contains(event.relatedTarget)) setShown(null)
    }}>
      {landmarks.map((landmark, i) => <button type="button" key={landmark.name} aria-label={landmark.name}
        className={shown === i ? 'landmark shown' : 'landmark'}
        style={{
          '--landmark-y': `${scalePercent(landmark.scale)}%`,
          '--landmark-compact-y': `calc(${Math.floor(i / 2) * 44}px + (100% - 176px) * ${scalePercent(landmark.scale) / 100})`,
        } as CSSProperties}
        onClick={() => { jumpTo(landmark.scale); setShown(i) }}>
        <span aria-hidden="true" className="landmark-dot" />
        <span aria-hidden="true" className="landmark-name" data-hud-block>{landmark.name}</span>
      </button>)}
    </div>
    <select className="mode slider-compact" aria-label="Zoom landmarks" value="" onChange={event => jumpTo(Number(event.target.value))}>
      <option value="" disabled>Landmarks</option>
      {landmarks.map(landmark => <option key={landmark.name} value={landmark.scale}>{landmark.name}</option>)}
    </select>
  </div>
}
