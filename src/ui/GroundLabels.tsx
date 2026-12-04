import type { RefObject } from 'react'
import { objects } from '../data/objects'
import { formatLength } from '../core/units'
import { useScaleStore } from '../state/useScaleStore'

export function GroundLabels({ element }: { element: RefObject<HTMLDivElement> }) {
  const select = useScaleStore(s => s.select)
  return <div ref={element} className="ground-labels" aria-label="Terrestrial and astronomical landmarks">
    {objects.map(o => <button type="button" className={o.measure ? 'ground-tag deep-tag' : 'ground-tag'} data-object={o.id} key={o.id} onClick={() => select(o.id, true)}>
      {o.name}<small>{o.visual === 'sagittarius-a' ? 'galactic center · 26,000 ly'
        : `${o.visual === 'planck' ? 'Theoretical scale · ' : o.measure?.prefix ?? ''}${formatLength(o.sizeMeters)}`}</small>
    </button>)}
    <span className="ground-tag orbit-tag cosmic-tag free-tag" data-hydrogen-nucleus>Hydrogen nucleus<small>landmark</small></span>
  </div>
}
