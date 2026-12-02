import { DESI_SCALE } from '../data/surveyObjects'
import { useScaleStore } from '../state/useScaleStore'

/** Opens the survey at an overview scale and enables its observed objects. */
export function openDesiView(snap = false) {
  const state = useScaleStore.getState()
  if (state.touring) state.setTouring(false)
  if (!state.hiddenFamilies.includes('illustrated-web')) state.toggleFamily('illustrated-web')
  for (const family of ['desi-galaxy', 'desi-quasar']) {
    if (state.hiddenFamilies.includes(family)) state.toggleFamily(family)
  }
  state.select(null)
  const portraitPadding = Math.log10(Math.max(1, .9 * window.innerHeight / window.innerWidth))
  const scale = DESI_SCALE + portraitPadding
  if (snap) state.setTarget(scale, true)
  else state.jumpTo(scale)
}
