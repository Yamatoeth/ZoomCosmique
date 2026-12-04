import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Component, useEffect, useLayoutEffect, useMemo, useRef, useState, type PropsWithChildren, type RefObject } from 'react'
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
import { PlanetSystems } from './space/PlanetSystems'
import { CosmicLayer } from './cosmic/CosmicLayer'
import { DeepSkyLayer } from './cosmic/DeepSkyLayer'
import { SurveyLayer } from './cosmic/SurveyLayer'
import { useTimeStore } from '../state/useTimeStore'

/** Advances the simulated date before the Solar System layers read it. */
function SolarClock() {
  useFrame((_, dt) => useTimeStore.getState().advance(Math.min(dt, .25)), -1)
  return null
}

type Labels = { labels: RefObject<HTMLDivElement>; orbitLabels: RefObject<HTMLDivElement>; cosmicLabels: RefObject<HTMLDivElement> }

function Exploration({ labels, orbitLabels, cosmicLabels }: Labels) {
  const subjects = useMemo(buildSubjects, [])
  const reducedMotion = useReducedMotion()
  const earthOpacity = useRef(1)
  const scene = useThree(s => s.scene)
  useLayoutEffect(() => {
    if (!import.meta.env.DEV) return
    const hiker = scene.getObjectByName('Human')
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
    <SolarClock />
    <OrbitalLayer labels={orbitLabels} />
    <SmallBodyModels />
    <PlanetSystems labels={orbitLabels} />
    <CosmicLayer labels={cosmicLabels} />
    <SurveyLayer />
    <DeepSkyLayer />
    <Effects reducedMotion={reducedMotion} />
    <Preload all />
  </>
}

const MAX_DPR = Math.min(2, window.devicePixelRatio || 1)

function SceneFallback() {
  return <p className="scene-fallback" role="status">
    The 3D view requires WebGL. <a href={`${import.meta.env.BASE_URL}guide/`}>Read the field guide</a>.
  </p>
}

class SceneBoundary extends Component<PropsWithChildren, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() { return { failed: true } }

  render() {
    return this.state.failed ? <SceneFallback /> : this.props.children
  }
}

export function Scene({ calibration, labels, orbitLabels, cosmicLabels }: { calibration: boolean } & Labels) {
  // Lower the pixel ratio when the frame rate drops, raise it back when it recovers.
  const [dpr, setDpr] = useState(MAX_DPR)
  return <SceneBoundary>
    <Canvas dpr={dpr} gl={{ logarithmicDepthBuffer: true, antialias: true, alpha: true }}
      camera={{ fov: FOV, near: 0.001, far: 10000, position: [0, 0, CAMERA_DISTANCE] }}
      fallback={<SceneFallback />}>
      <PerformanceMonitor bounds={() => [45, 58]} flipflops={4}
        onDecline={() => setDpr(d => Math.max(1, d - .25))}
        onIncline={() => setDpr(d => Math.min(MAX_DPR, d + .25))}
        onFallback={() => setDpr(1)} />
      {calibration ? <>
        <ScaleControls />
        {cubes.map((cube, index) => <CalibrationCube key={cube.id} cube={cube} index={index} />)}
      </> : <Exploration labels={labels} orbitLabels={orbitLabels} cosmicLabels={cosmicLabels} />}
    </Canvas>
  </SceneBoundary>
}
