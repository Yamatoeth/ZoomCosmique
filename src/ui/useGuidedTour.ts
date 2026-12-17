import { useEffect } from 'react'
import { prefersReducedMotion } from '../core/useReducedMotion'
import { DEEP_MICRO_FROM } from '../core/worlds'
import { crossedTransitions, readingTime, tourNarration } from '../data/narration'
import { tourStops } from '../data/tour'
import { useScaleStore } from '../state/useScaleStore'
import type { useNarration } from './useNarration'

type Destination = { scale: number; text: string; id?: string }

function route(from: number, index: number): Destination[] {
  const stop = tourStops[index]!
  return [...crossedTransitions(from, stop.scale), { ...stop, text: tourNarration[stop.narration] }]
}

const ease = (t: number) => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2

/** The guided tour is switched off for now (too slow); set to true to bring back the Space key. */
export const GUIDED_TOUR = false

export function useGuidedTour(enabled: boolean, captions: ReturnType<typeof useNarration>['controls']) {
  const touring = useScaleStore(s => s.touring)
  const revision = useScaleStore(s => s.tourRevision)

  useEffect(() => {
    if (!enabled || !GUIDED_TOUR) return
    const key = (event: KeyboardEvent) => {
      if (event.key !== ' ' || event.repeat || event.defaultPrevented || document.querySelector('dialog[open]')
        || (event.target instanceof Element && event.target.closest('button, input, select, textarea, a, [role="slider"], [contenteditable]'))) return
      event.preventDefault()
      const { touring, setTouring } = useScaleStore.getState()
      setTouring(!touring)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [enabled])

  useEffect(() => {
    if (!enabled || !touring) return
    const store = useScaleStore.getState
    let frame = 0, elapsed = 0, previous = performance.now(), holding = false, wasPaused = false
    let from = store().L
    let destinations = route(from, store().tourIndex)
    const resetClock = () => { previous = performance.now() }
    document.addEventListener('visibilitychange', resetClock)

    function tick(time: number) {
      const state = store()
      if (!state.touring || state.tourRevision !== revision) return
      const dt = Math.max(0, time - previous)
      previous = time
      const destination = destinations[0]!
      if (!state.tourPaused && !document.hidden) {
        if (wasPaused && !holding) {
          from = state.L
          elapsed = 0
        }
        elapsed += dt
        if (holding) {
          if (elapsed >= readingTime(destination.text)) {
            captions.clear()
            destinations.shift()
            if (destination.id) {
              const next = state.tourIndex + 1
              if (next === tourStops.length) { state.setTouring(false); return }
              useScaleStore.setState({ tourIndex: next, selected: null })
              destinations = route(state.L, next)
            }
            holding = false
            elapsed = 0
            from = state.L
          }
        } else {
          const reduced = prefersReducedMotion()
          const speed = tourStops[state.tourIndex]!.speed ?? (state.tourIndex === 0 ? 3.5 : from < DEEP_MICRO_FROM ? 1.15 : .6)
          const duration = Math.max(600, Math.abs(destination.scale - from) / speed * 1000)
          const progress = reduced ? 1 : Math.min(1, elapsed / duration)
          if (progress === 1 && (reduced || Math.abs(state.L - destination.scale) < .025)) {
            state.setTarget(destination.scale, true)
            if (destination.id) state.select(destination.id)
            captions.show(destination.text)
            holding = true
            elapsed = 0
          } else {
            state.setTarget(from + (destination.scale - from) * ease(progress))
          }
        }
      }
      wasPaused = state.tourPaused
      frame = requestAnimationFrame(tick)
    }

    frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame)
      document.removeEventListener('visibilitychange', resetClock)
      captions.clear()
    }
  }, [enabled, touring, revision, captions])
}
