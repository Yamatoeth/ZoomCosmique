import { useState, useSyncExternalStore, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react'
import { MAX_L, MIN_L } from '../core/scaleMath'
import { scalePercent, worldIndex, worlds } from '../core/worlds'
import { objects } from '../data/objects'
import { frameScale, useScaleStore } from '../state/useScaleStore'

const ticks = Array.from({ length: Math.floor(MAX_L) - MIN_L + 1 }, (_, i) => MIN_L + i)
const namedStops: Readonly<Record<string, string>> = { planck: 'Planck', terre: 'Earth', voielactee: 'Milky Way', univers: 'Universe' }
// The four extra stops are hidden when the bar is short, so the main ones keep their room.
const minorStops = new Set(['groupelocal', 'soleil', 'atome', 'proton'])
const landmarks = ['univers', 'groupelocal', 'voielactee', 'proxima-distance', 'soleil', 'terre', 'humain', 'globule', 'atome', 'proton', 'quark', 'planck'].map(id => ({
  name: objects.find(object => object.id === id)!.name,
  scale: frameScale(id)!,
  shortName: namedStops[id],
  minor: minorStops.has(id),
}))
const majorIndex = (i: number) => landmarks.slice(0, i).filter(landmark => !landmark.minor).length
const bands = [...worlds].reverse().map((world, i) =>
  `${world.color} ${scalePercent(worlds[worlds.length - i]?.from ?? MAX_L)}% ${scalePercent(world.from)}%`
)
const portraitHud = window.matchMedia('(max-width: 650px)')
const isPortraitHud = () => portraitHud.matches
const watchPortraitHud = (notify: () => void) => {
  portraitHud.addEventListener('change', notify)
  return () => portraitHud.removeEventListener('change', notify)
}

export function ScaleSlider() {
  const [shown, setShown] = useState<number | null>(null)
  const horizontal = useSyncExternalStore(watchPortraitHud, isPortraitHud)
  const L = useScaleStore(s => Math.round(s.L * 200) / 200)
  const jumpTo = useScaleStore(s => s.jumpTo)

  const fromPointer = (event: PointerEvent) => {
    const box = event.currentTarget.getBoundingClientRect()
    setShown(null)
    const fraction = horizontal ? (event.clientX - box.left) / box.width : (box.bottom - event.clientY) / box.height
    jumpTo(MIN_L + fraction * (MAX_L - MIN_L))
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

  return <div className="scale-slider">
    <div className="slider-input" data-hud-block role="slider" tabIndex={0}
      aria-label="Scale" aria-orientation={horizontal ? 'horizontal' : 'vertical'} aria-valuemin={MIN_L} aria-valuemax={MAX_L}
      aria-valuenow={L} aria-valuetext={`${worlds[worldIndex(L)]!.name}, 10 to the power of ${L.toLocaleString('en-US')} meters`}
      onKeyDown={fromKey}
      onPointerDown={event => { event.currentTarget.setPointerCapture(event.pointerId); fromPointer(event) }}
      onPointerMove={event => { if (event.currentTarget.hasPointerCapture(event.pointerId)) fromPointer(event) }}>
      <div className="slider-rail" style={{ background: `linear-gradient(${horizontal ? 'to left' : 'to bottom'}, ${bands.join(', ')})` }} />
      {ticks.map(t => <span key={t} className={t % 4 ? 'slider-tick' : 'slider-tick major'}
        style={{ '--slider-position': `${scalePercent(t)}%` } as CSSProperties} />)}
      <div className="slider-thumb" style={{ '--slider-position': `${scalePercent(L)}%` } as CSSProperties} />
    </div>
    <div className="slider-landmarks" role="group" aria-label="Zoom landmarks" onBlur={event => {
      if (!event.currentTarget.contains(event.relatedTarget)) setShown(null)
    }}>
      {landmarks.map((landmark, i) => <button type="button" key={landmark.name} aria-label={landmark.name} title={horizontal ? undefined : landmark.name}
        className={`landmark${landmark.shortName ? ' landmark-key' : ''}${landmark.minor ? ' landmark-minor' : ''}${shown === i ? ' shown' : ''}`}
        style={{
          '--landmark-y': `${scalePercent(landmark.scale)}%`,
          '--landmark-compact-y': `calc(${Math.floor(majorIndex(i) / 2) * 44}px + (100% - 176px) * ${scalePercent(landmark.scale) / 100})`,
        } as CSSProperties}
        onClick={() => { jumpTo(landmark.scale); setShown(i) }}>
        <span aria-hidden="true" className="landmark-dot" />
        {horizontal && <span aria-hidden="true" className="landmark-name" data-hud-block>{landmark.shortName}</span>}
      </button>)}
    </div>
    <select className="mode slider-compact" data-hud-block aria-label="All zoom landmarks" value="" onChange={event => jumpTo(Number(event.target.value))}>
      <option value="" disabled>{horizontal ? 'All' : 'Landmarks'}</option>
      {landmarks.map(landmark => <option key={landmark.name} value={landmark.scale}>{landmark.name}</option>)}
    </select>
  </div>
}
