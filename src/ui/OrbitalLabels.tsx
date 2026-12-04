import type { RefObject } from 'react'
import { orbits } from '../data/orbits'
import { familyNames, smallBodies } from '../data/smallBodies'
import { moons, parentNames } from '../data/moons'
import { JWST } from '../data/jwst'
import { useScaleStore } from '../state/useScaleStore'

const number = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 })
export function OrbitalLabels({ element }: { element: RefObject<HTMLDivElement> }) {
  // Opens the planet's card without zooming: the orbital view stays in place.
  const select = useScaleStore(s => s.select)
  const visitTo = useScaleStore(s => s.visitTo)
  return <div ref={element} className="ground-labels" aria-label="Planets in orbit">
    {orbits.map(o => <button type="button" className="ground-tag orbit-tag" data-orbit={o.id} key={o.id} onClick={() => select(o.id)}>
      {o.name}<small>{number.format(o.a)} AU</small>
    </button>)}
    {smallBodies.map(b => <button type="button" className={`ground-tag orbit-tag small-tag small-${b.family}`} data-small={b.id} key={b.id}
      onClick={() => visitTo(b.id)} title={`${familyNames[b.family]} · click to visit`}>
      {b.name}<small>{familyNames[b.family]}</small>
    </button>)}
    {moons.map(m => <button type="button" className="ground-tag orbit-tag small-tag moon-tag" data-moon={m.id} key={m.id}
      onClick={() => select(m.id)} title={`Moon of ${parentNames[m.parent]}`}>
      {m.name}<small>{parentNames[m.parent]}</small>
    </button>)}
    <button type="button" className="ground-tag orbit-tag small-tag moon-tag jwst-tag" data-moon={JWST.id}
      onClick={() => visitTo(JWST.id)} title="Space telescope at the Sun–Earth L2 point · click to visit">
      JWST<small>Sun–Earth L2</small>
    </button>
  </div>
}
