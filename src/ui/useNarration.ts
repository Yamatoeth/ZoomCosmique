import { useEffect, useMemo, useState } from 'react'
import { crossedTransitions, readingTime } from '../data/narration'
import { useScaleStore } from '../state/useScaleStore'

/** Subtitles of the guided tour, and optional captions at the great transitions while exploring. */
export function useNarration(enabled: boolean) {
  const [tourText, setTourText] = useState('')
  const [freeText, setFreeText] = useState('')
  const [freeCaptions, setFreeCaptions] = useState(true)
  const controls = useMemo(() => ({
    show(text: string) { setTourText(text) },
    clear() { setTourText('') },
  }), [])

  useEffect(() => {
    if (!enabled || !freeCaptions) return
    let timer = 0
    const unsubscribe = useScaleStore.subscribe((state, previous) => {
      // No transition captions on the tour (it has its own), slider jumps, or while flying to or
      // visiting an object: they describe the path above the Earth.
      if (state.touring || state.sliderJump || state.visit) {
        if (!previous.touring && !previous.sliderJump && !previous.visit) {
          window.clearTimeout(timer)
          setFreeText('')
        }
        return
      }
      if (previous.touring || state.L === previous.L) return
      const cue = crossedTransitions(previous.L, state.L).at(-1)
      if (!cue) return
      window.clearTimeout(timer)
      setFreeText(cue.text)
      timer = window.setTimeout(() => setFreeText(''), readingTime(cue.text))
    })
    return () => { unsubscribe(); window.clearTimeout(timer) }
  }, [enabled, freeCaptions])

  return {
    controls, text: tourText || (freeCaptions ? freeText : ''), freeCaptions,
    toggleFreeCaptions: () => {
      setFreeText('')
      setFreeCaptions(value => !value)
    },
  }
}
