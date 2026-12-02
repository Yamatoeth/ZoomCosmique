import { useEffect, useRef } from 'react'
import { useScaleStore } from '../state/useScaleStore'

export function Intro({ onStart }: { onStart: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const element = dialog.current!
    element.showModal()
    return () => element.close()
  }, [])

  const start = (tour: boolean) => {
    dialog.current?.close()
    if (tour) useScaleStore.getState().setTouring(true)
    onStart()
  }

  return <dialog ref={dialog} className="intro" aria-labelledby="intro-title" onCancel={event => {
    event.preventDefault()
    start(false)
  }}>
    <div className="intro-panel">
      <h2 id="intro-title">From the Planck length<br />to the observable universe</h2>
      <p>Scroll or pinch to change scale. Compare everyday objects, explore the planets, and find thousands of stars and galaxies at their observed positions.</p>
      <div className="intro-actions">
        <button type="button" className="mode primary" onClick={() => start(false)} autoFocus>Start exploring</button>
        <button type="button" className="mode" onClick={() => start(true)}>Guided tour <span aria-hidden="true">▶</span></button>
      </div>
      <a className="intro-guide" href={`${import.meta.env.BASE_URL}guide/`}>Read the field guide</a>
    </div>
  </dialog>
}
