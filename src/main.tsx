import { StrictMode, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import { Scene } from './scene/Scene'
import { Hud } from './ui/Hud'
import { GroundLabels } from './ui/GroundLabels'
import { OrbitalLabels } from './ui/OrbitalLabels'
import { CosmicLabels } from './ui/CosmicLabels'
import { openDesiView } from './core/desiView'
import { frameScale, useScaleStore } from './state/useScaleStore'
import { atlasEntry } from './data/atlas'
import { findDesiObject, loadGalacticObjects } from './data/surveyObjects'
import '@fontsource-variable/space-grotesk'
import '@fontsource-variable/jetbrains-mono'
import './style.css'

const query = new URLSearchParams(window.location.search)
const view = query.get('view')
const calibration = view === 'calibration' || query.get('vue') === 'etalonnage'
const desi = !calibration && view === 'desi'
const objectId = !calibration && !desi ? query.get('object') : null
const objectScale = objectId ? frameScale(objectId) : null
const objectEntry = objectId && objectScale === null ? atlasEntry(objectId) : null
// Survey objects (exoplanet systems, pulsars, DESI targets) are only known once their catalog has loaded.
const surveyId = objectId && objectScale === null && !objectEntry && /^(exo-|psr-|snr-|desi-)/.test(objectId) ? objectId : null
const skipIntro = desi || objectScale !== null || !!objectEntry || !!surveyId

function openObject(id: string) {
  const state = useScaleStore.getState()
  const entry = atlasEntry(id)
  if (!entry) return
  if (entry.visit) state.visitTo(id)
  else state.select(id, true)
}

if (desi) {
  openDesiView(true)
} else if (objectId && objectScale !== null) {
  const state = useScaleStore.getState()
  state.setTarget(objectScale, true)
  state.select(objectId)
} else if (objectEntry) {
  openObject(objectEntry.id)
} else if (surveyId) {
  const loading = surveyId.startsWith('desi-') ? findDesiObject(surveyId.slice(5)) : loadGalacticObjects()
  void loading.then(() => openObject(surveyId)).catch(() => { /* The explorer still opens. */ })
}

function App() {
  const labels = useRef<HTMLDivElement>(null)
  const orbitLabels = useRef<HTMLDivElement>(null)
  const cosmicLabels = useRef<HTMLDivElement>(null)
  return <main className={calibration ? 'calibration' : 'exploration'} aria-label="Interactive 3D scale explorer">
      <Scene calibration={calibration} labels={labels} orbitLabels={orbitLabels} cosmicLabels={cosmicLabels} />
      {!calibration && <GroundLabels element={labels} />}
      {!calibration && <OrbitalLabels element={orbitLabels} />}
      {!calibration && <CosmicLabels element={cosmicLabels} />}
      <Hud calibration={calibration} skipIntro={skipIntro} />
  </main>
}
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
