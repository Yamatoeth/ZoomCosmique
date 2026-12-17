import { useEffect, useRef } from 'react'
import { GUIDED_TOUR } from './useGuidedTour'

export function Help({ calibration }: { calibration: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const open = () => {
    if (!document.querySelector('dialog[open]')) dialog.current?.showModal()
  }

  useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      if (event.key !== '?' || event.ctrlKey || event.altKey || event.metaKey) return
      open()
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  }, [])

  return <>
    <button className="mode icon-button" type="button" aria-label="Shortcuts" aria-haspopup="dialog" onClick={open}>?</button>
    <dialog className="credits shortcuts" ref={dialog} aria-labelledby="shortcuts-title">
      <h2 id="shortcuts-title">Shortcuts</h2>
      <dl>
        <dt>Scroll, pinch, <kbd>↑</kbd> <kbd>↓</kbd> ou <kbd>+</kbd> <kbd>−</kbd></dt><dd>Zoom</dd>
        <dt>Drag</dt><dd>Rotate around the scene</dd>
        {!calibration && <>
          {GUIDED_TOUR && <><dt><kbd>Space</kbd></dt><dd>Start or stop the tour</dd></>}
          <dt>Click or tap a landmark</dt><dd>Open its profile</dd>
        </>}
        <dt><kbd>Esc</kbd></dt><dd>Close the profile or dialog</dd>
        <dt><kbd>?</kbd></dt><dd>Open shortcuts</dd>
      </dl>
      {!calibration && <p><a href={`${import.meta.env.BASE_URL}guide/`}>Read the field guide</a></p>}
      <form method="dialog"><button className="mode" autoFocus>Close</button></form>
    </dialog>
  </>
}
