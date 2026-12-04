import { useEffect, useState } from 'react'
import { frameScale, useScaleStore } from '../state/useScaleStore'

export function Intro() {
  const [visible, setVisible] = useState(true)

  useEffect(() => {
    if (!visible) return
    const unsubscribe = useScaleStore.subscribe((state, previous) => {
      if (state.targetL !== previous.targetL || state.selected || state.touring) setVisible(false)
    })
    const dismiss = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !document.querySelector('dialog[open]')) setVisible(false)
    }
    window.addEventListener('keydown', dismiss)
    return () => { unsubscribe(); window.removeEventListener('keydown', dismiss) }
  }, [visible])

  const jump = (id: string) => {
    const scale = frameScale(id)
    if (scale === null) return
    const state = useScaleStore.getState()
    state.jumpTo(scale)
    state.select(id)
    setVisible(false)
  }

  if (!visible) return null
  return <section className="intro" data-hud-block aria-labelledby="intro-title">
    <h2 id="intro-title">Explore<br /> the universe</h2>
    <p>Start beside a hiker, then zoom out to the planets, the stars and the farthest galaxies.
      <span className="desktop"> Scroll to zoom and drag to rotate.</span><span className="touch"> Pinch to zoom and drag to rotate.</span></p>
    <div className="intro-actions">
      <button type="button" className="mode primary" onClick={() => useScaleStore.getState().setTouring(true)}>Take the guided tour</button>
      <button type="button" className="mode" onClick={() => jump('voielactee')}>Fly to the Milky Way</button>
    </div>
    <div className="intro-links">
      <button type="button" className="intro-dismiss" onClick={() => jump('atome')}>Or zoom into an atom</button>
      <button type="button" className="intro-dismiss" onClick={() => setVisible(false)}>Explore freely</button>
      <a className="intro-guide" href={`${import.meta.env.BASE_URL}guide/`}>Field guide</a>
    </div>
  </section>
}
