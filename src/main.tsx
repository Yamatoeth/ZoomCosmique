import { StrictMode, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import { Scene } from './scene/Scene'
import { Hud } from './ui/Hud'
import { GroundLabels } from './ui/GroundLabels'
import { OrbitalLabels } from './ui/OrbitalLabels'
import { CosmicLabels } from './ui/CosmicLabels'
import './style.css'

const calibration = new URLSearchParams(window.location.search).get('vue') === 'etalonnage'

function App() {
  const labels = useRef<HTMLDivElement>(null)
  const orbitLabels = useRef<HTMLDivElement>(null)
  const cosmicLabels = useRef<HTMLDivElement>(null)
  return <main className={calibration ? 'calibration' : 'exploration'} aria-label="Exploration des échelles en trois dimensions">
      <Scene calibration={calibration} labels={labels} orbitLabels={orbitLabels} cosmicLabels={cosmicLabels} />
      {!calibration && <GroundLabels element={labels} />}
      {!calibration && <OrbitalLabels element={orbitLabels} />}
      {!calibration && <CosmicLabels element={cosmicLabels} />}
      <Hud calibration={calibration} />
  </main>
}
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
