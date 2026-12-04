import { useRef } from 'react'
import { atlasFamilies, type AtlasFamily } from '../data/atlas'
import { useScaleStore } from '../state/useScaleStore'

const surveyLayers = new Set<AtlasFamily>(['desi-galaxy', 'desi-quasar', 'illustrated-web'])
const selectable = atlasFamilies.filter(family => family.filter)
const groups = [
  { title: 'Objects', families: selectable.filter(family => !surveyLayers.has(family.id)) },
  { title: 'Surveys and illustrations', families: selectable.filter(family => surveyLayers.has(family.id)) },
]

export function Layers() {
  const dialog = useRef<HTMLDialogElement>(null)
  const hidden = useScaleStore(s => s.hiddenFamilies)
  const toggleFamily = useScaleStore(s => s.toggleFamily)
  const showPlanetOrbits = useScaleStore(s => s.showPlanetOrbits)
  const togglePlanetOrbits = useScaleStore(s => s.togglePlanetOrbits)
  const showSmallBodyOrbits = useScaleStore(s => s.showSmallBodyOrbits)
  const toggleSmallBodyOrbits = useScaleStore(s => s.toggleSmallBodyOrbits)

  return <>
    <button className="mode layers-button" type="button" aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>
      Layers
    </button>
    <dialog className="credits layers-dialog" ref={dialog} aria-labelledby="layers-title">
      <div className="catalogue-heading">
        <h2 id="layers-title">Layers</h2>
        <form method="dialog"><button className="mode">Done</button></form>
      </div>
      <div className="layers-content">
        <fieldset className="layer-options">
          <legend className="caption">Orbits</legend>
          <label><input type="checkbox" checked={showPlanetOrbits} onChange={togglePlanetOrbits} />Planet orbits</label>
          <label><input type="checkbox" checked={showSmallBodyOrbits} onChange={toggleSmallBodyOrbits} />Small-body orbits</label>
        </fieldset>
        {groups.map(({ title, families }) => <fieldset className="layer-options" key={title}>
          <legend className="caption">{title}</legend>
          {families.map(family => <label key={family.id}>
            <input type="checkbox" checked={!hidden.includes(family.id)} onChange={() => toggleFamily(family.id)} />{family.name}
          </label>)}
        </fieldset>)}
      </div>
    </dialog>
  </>
}
