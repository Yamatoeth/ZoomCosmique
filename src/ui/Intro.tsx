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
      <h2 id="intro-title">De la longueur de Planck<br />à l’univers observable</h2>
      <p>Faites défiler ou pincez pour changer d’échelle. Comparez des objets du quotidien, explorez les planètes et retrouvez les positions mesurées de milliers d’étoiles et de galaxies.</p>
      <div className="intro-actions">
        <button type="button" className="mode primary" onClick={() => start(false)} autoFocus>Commencer</button>
        <button type="button" className="mode" onClick={() => start(true)}>Visite guidée <span aria-hidden="true">▶</span></button>
      </div>
    </div>
  </dialog>
}
