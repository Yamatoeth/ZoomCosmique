import type { RefObject } from 'react'
import { objects } from '../data/objects'
import { formatLength } from '../core/units'
import { useScaleStore } from '../state/useScaleStore'

export function GroundLabels({ element }: { element: RefObject<HTMLDivElement> }) {
  const select = useScaleStore(s => s.select)
  return <div ref={element} className="ground-labels" aria-label="Repères terrestres et astronomiques">
    {objects.map(o => <button type="button" className={o.measure ? 'ground-tag deep-tag' : 'ground-tag'} data-object={o.id} key={o.id} onClick={() => select(o.id, true)}>
      {o.name}<small>{o.visual === 'sagittarius-a' ? 'centre galactique · 26 000 al'
        : `${o.visual === 'planck' ? 'Échelle théorique · ' : o.measure?.prefix ?? ''}${formatLength(o.sizeMeters)}`}</small>
    </button>)}
    <span className="ground-tag orbit-tag cosmic-tag" data-hydrogen-nucleus>Noyau d’hydrogène<small>repère</small></span>
  </div>
}
