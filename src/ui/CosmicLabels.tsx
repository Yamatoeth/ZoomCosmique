import type { RefObject } from 'react'
import { cosmicLabels } from '../scene/cosmic/labels'
import { useScaleStore } from '../state/useScaleStore'

export function CosmicLabels({ element }: { element: RefObject<HTMLDivElement> }) {
  const select = useScaleStore(s => s.select)
  return <div ref={element} className="ground-labels" aria-label="Stars, galaxies, and clusters">
    {cosmicLabels.map(l => l.card
      ? <button type="button" className="ground-tag orbit-tag cosmic-card-tag" data-cosmic={l.id} key={l.id} onClick={() => select(l.card!)}>{l.name}</button>
      : <span className="ground-tag orbit-tag cosmic-tag" data-cosmic={l.id} key={l.id}>{l.name}</span>)}
  </div>
}
