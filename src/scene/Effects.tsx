import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Bloom, ChromaticAberration, EffectComposer, ToneMapping, Vignette } from '@react-three/postprocessing'
import { ToneMappingMode, type ChromaticAberrationEffect } from 'postprocessing'
import { Vector2 } from 'three'
import { useScaleStore } from '../state/useScaleStore'

/**
 * Bloom only catches HDR highlights (photospheres, orbital glints), then ACES
 * tone mapping replaces the renderer's own, which is skipped for render targets.
 * A faint chromatic fringe follows the zoom speed.
 */
export function Effects({ reducedMotion }: { reducedMotion: boolean }) {
  const chroma = useRef<ChromaticAberrationEffect>(null)
  const state = useRef({ last: useScaleStore.getState().L, speed: 0 })

  useFrame((_, dt) => {
    const s = state.current
    const L = useScaleStore.getState().L
    const raw = Math.abs(L - s.last) / Math.max(dt, 1e-3)
    s.last = L
    s.speed += (raw - s.speed) * -Math.expm1(-6 * dt)
    // Decades per second → a fringe of at most ~2 px at 1080p.
    const amount = Math.min(.0018, s.speed * .0009)
    chroma.current?.offset.set(amount, amount * .6)
  })

  const effects = [
    <Bloom key="bloom" mipmapBlur luminanceThreshold={1} luminanceSmoothing={.25} intensity={.75} radius={.7} />,
    ...(reducedMotion ? [] : [<ChromaticAberration key="chroma" ref={chroma as never /* the wrapper types the ref as the class, not the instance */} offset={new Vector2()} radialModulation modulationOffset={.25} />]),
    <Vignette key="vignette" offset={.32} darkness={.5} />,
    <ToneMapping key="tone" mode={ToneMappingMode.ACES_FILMIC} />,
  ]
  return <EffectComposer multisampling={4}>{effects}</EffectComposer>
}
