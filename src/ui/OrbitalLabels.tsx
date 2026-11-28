import type { RefObject } from 'react'
import { orbits } from '../data/orbits'
import { familyNames, smallBodies } from '../data/smallBodies'
import { useScaleStore } from '../state/useScaleStore'

const number = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 })
export function OrbitalLabels({ element }: { element: RefObject<HTMLDivElement> }) {
  // Opens the planet's card without zooming: the orbital view stays in place.
  const select = useScaleStore(s => s.select)
  const visitTo = useScaleStore(s => s.visitTo)
  return <div ref={element} className="ground-labels" aria-label="Planètes sur leurs orbites">
    {orbits.map(o => <button type="button" className="ground-tag orbit-tag" data-orbit={o.id} key={o.id} onClick={() => select(o.id)}>
      {o.name}<small>{number.format(o.a)} UA</small>
    </button>)}
    {smallBodies.map(b => <button type="button" className={`ground-tag orbit-tag small-tag small-${b.family}`} data-small={b.id} key={b.id}
      onClick={() => visitTo(b.id)} title={`${familyNames[b.family]} · cliquer pour y aller`}>
      {b.name}<small>{familyNames[b.family]}</small>
    </button>)}
  </div>
}
