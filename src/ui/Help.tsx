import { useEffect, useRef } from 'react'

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
    <button className="mode icon-button" type="button" aria-label="Raccourcis" aria-haspopup="dialog" onClick={open}>?</button>
    <dialog className="credits shortcuts" ref={dialog} aria-labelledby="shortcuts-title">
      <h2 id="shortcuts-title">Raccourcis</h2>
      <dl>
        <dt>Molette, pincement, <kbd>↑</kbd> <kbd>↓</kbd> ou <kbd>+</kbd> <kbd>−</kbd></dt><dd>Zoomer</dd>
        <dt>Glisser</dt><dd>Tourner autour de la scène</dd>
        {!calibration && <>
          <dt><kbd>Espace</kbd></dt><dd>Lancer ou arrêter la visite</dd>
          <dt>Cliquer ou toucher un repère</dt><dd>Ouvrir sa fiche</dd>
        </>}
        <dt><kbd>Échap</kbd></dt><dd>Fermer la fiche ou le panneau</dd>
        <dt><kbd>?</kbd></dt><dd>Ouvrir les raccourcis</dd>
      </dl>
      <form method="dialog"><button className="mode" autoFocus>Fermer</button></form>
    </dialog>
  </>
}
