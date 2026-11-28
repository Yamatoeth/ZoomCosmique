import { Canvas, useThree } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { PerformanceMonitor, Preload } from '@react-three/drei'
import { useReducedMotion } from '../core/useReducedMotion'
import { Effects } from './Effects'
import { CAMERA_DISTANCE, FOV } from '../core/scaleMath'
import { ScaleControls } from '../controls/ScaleControls'
import { cubes } from '../data/objects'
import { CalibrationCube } from './CalibrationCube'
import { Landscape } from './Landscape'
import { Human } from './Human'
import { buildSubjects, disposeSubjects } from './ground/catalogue'
import { GroundLayer } from './ground/GroundLayer'
import { verifyGroundClearance } from './ground/clearance'
import { Stars } from './space/Stars'
import { OrbitalLayer } from './space/OrbitalLayer'
import { SmallBodyModels } from './space/SmallBodyModels'
import { CosmicLayer } from './cosmic/CosmicLayer'
import { DeepSkyLayer } from './cosmic/DeepSkyLayer'

type Labels = { labels: RefObject<HTMLDivElement>; orbitLabels: RefObject<HTMLDivElement>; cosmicLabels: RefObject<HTMLDivElement> }

function Exploration({ labels, orbitLabels, cosmicLabels }: Labels) {
  const subjects = useMemo(buildSubjects, [])
  const reducedMotion = useReducedMotion()
  const earthOpacity = useRef(1)
  const scene = useThree(s => s.scene)
  useLayoutEffect(() => {
    if (!import.meta.env.DEV) return
    const hiker = scene.getObjectByName('Humain')
    if (hiker) verifyGroundClearance(subjects, hiker)
  }, [scene, subjects])
  useEffect(() => () => disposeSubjects(subjects), [subjects])
  return <>
    <ScaleControls subjects={subjects} />
    <Landscape comparisonOpacity={earthOpacity} />
    <Stars />
    <hemisphereLight args={['#e5f2ff', '#ac9e77', 1.5]} />
    <directionalLight position={[-3, 5, 3]} color="#fff0d8" intensity={2.35} />
    <Human />
    <GroundLayer subjects={subjects} labels={labels} earthOpacity={earthOpacity} />
    <OrbitalLayer labels={orbitLabels} />
    <SmallBodyModels />
    <CosmicLayer labels={cosmicLabels} />
    <DeepSkyLayer />
    <Effects reducedMotion={reducedMotion} />
    <Preload all />
  </>
}

const MAX_DPR = Math.min(2, window.devicePixelRatio || 1)

export function Scene({ calibration, labels, orbitLabels, cosmicLabels }: { calibration: boolean } & Labels) {
  // Lower the pixel ratio when the frame rate drops, raise it back when it recovers.
  const [dpr, setDpr] = useState(MAX_DPR)
  return (
    <Canvas dpr={dpr} gl={{ logarithmicDepthBuffer: true, antialias: true, alpha: true }}
      camera={{ fov: FOV, near: 0.001, far: 10000, position: [0, 0, CAMERA_DISTANCE] }}
      fallback={<p>WebGL est nécessaire pour afficher les cubes en 3D.</p>}>
      <PerformanceMonitor bounds={() => [45, 58]} flipflops={4}
        onDecline={() => setDpr(d => Math.max(1, d - .25))}
        onIncline={() => setDpr(d => Math.min(MAX_DPR, d + .25))}
        onFallback={() => setDpr(1)} />
      {calibration ? <>
        <ScaleControls />
        {cubes.map((cube, index) => <CalibrationCube key={cube.id} cube={cube} index={index} />)}
      </> : <Exploration labels={labels} orbitLabels={orbitLabels} cosmicLabels={cosmicLabels} />}
    </Canvas>
  )
}
