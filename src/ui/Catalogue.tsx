import { useEffect, useMemo, useRef, useState } from 'react'
import { formatLength } from '../core/units'
import { atlas, atlasFamilies, searchAtlas, type AtlasEntry } from '../data/atlas'
import { LY } from '../data/cosmos'
import { useScaleStore } from '../state/useScaleStore'

/** Opens an entry: a flight to its real place, or a jump to its scale. */
export function openEntry(entry: AtlasEntry) {
  const store = useScaleStore.getState()
  if (entry.visit) store.visitTo(entry.id)
  else store.select(entry.id, true)
}

/**
 * The atlas panel: a forgiving search over every object of the site, the list
 * by family, and the scene filters. Opens with the button, « / » or Ctrl+K.
 */
export function Catalogue() {
  const dialog = useRef<HTMLDialogElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const hidden = useScaleStore(s => s.hiddenFamilies)
  const toggleFamily = useScaleStore(s => s.toggleFamily)
  const showPlanetOrbits = useScaleStore(s => s.showPlanetOrbits)
  const togglePlanetOrbits = useScaleStore(s => s.togglePlanetOrbits)
  const showSmallBodyOrbits = useScaleStore(s => s.showSmallBodyOrbits)
  const toggleSmallBodyOrbits = useScaleStore(s => s.toggleSmallBodyOrbits)
  const results = useMemo(() => searchAtlas(query).slice(0, 40), [query])

  const open = () => {
    dialog.current?.showModal()
    setQuery('')
    setActive(0)
    requestAnimationFrame(() => input.current?.focus())
  }
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      const typing = event.target instanceof HTMLElement && event.target.closest('input, textarea, [contenteditable]')
      if (document.querySelector('dialog[open]') || typing) return
      if (event.key === '/' || (event.key.toLowerCase() === 'k' && (event.ctrlKey || event.metaKey))) {
        event.preventDefault()
        open()
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])

  const choose = (entry: AtlasEntry) => {
    dialog.current?.close()
    openEntry(entry)
  }
  const describe = (entry: AtlasEntry) => [entry.sizeMeters === undefined ? null : formatLength(entry.sizeMeters),
    entry.distanceLy ? `à ${formatLength(entry.distanceLy * LY)}` : null]
    .filter(Boolean).join(' · ')

  return <>
    <button type="button" className="mode catalogue-button" aria-haspopup="dialog" onClick={open} aria-keyshortcuts="/ Control+K">
      <span aria-hidden="true">⌕</span>Catalogue
    </button>
    <dialog className="credits catalogue" ref={dialog} aria-labelledby="catalogue-title">
      <h2 id="catalogue-title">Catalogue</h2>
      <input ref={input} type="search" className="catalogue-search" placeholder="Rechercher : Pléiades, Bennu, globule…"
        aria-label="Rechercher un objet" value={query} aria-controls="catalogue-results"
        onChange={e => { setQuery(e.target.value); setActive(0) }}
        onKeyDown={e => {
          if (e.key === 'ArrowDown') { e.preventDefault(); setActive(i => Math.min(results.length - 1, i + 1)) }
          if (e.key === 'ArrowUp') { e.preventDefault(); setActive(i => Math.max(0, i - 1)) }
          if (e.key === 'Enter' && results[active]) {
            // Without this, the key would also press the « Catalogue » button that regains focus.
            e.preventDefault()
            const entry = results[active]!
            setTimeout(() => choose(entry), 0)
          }
        }} />
      <fieldset className="catalogue-filters">
        <legend className="caption">Afficher dans la scène</legend>
        <label><input type="checkbox" checked={showPlanetOrbits} onChange={togglePlanetOrbits} />Orbites des planètes</label>
        <label><input type="checkbox" checked={showSmallBodyOrbits} onChange={toggleSmallBodyOrbits} />Orbites des petits corps</label>
        {atlasFamilies.filter(f => f.filter).map(f => <label key={f.id}>
          <input type="checkbox" checked={!hidden.includes(f.id)} onChange={() => toggleFamily(f.id)} />{f.name}
        </label>)}
      </fieldset>
      <div id="catalogue-results" className="catalogue-results" role="listbox" aria-label="Résultats">
        {query.trim()
          ? results.length
            ? results.map((entry, i) => <button key={entry.id} type="button" role="option" aria-selected={i === active}
                className="catalogue-item" onMouseEnter={() => setActive(i)} onClick={() => choose(entry)}>
                <strong>{entry.name}</strong>
                <small>{atlasFamilies.find(f => f.id === entry.family)!.name} · {describe(entry)}</small>
              </button>)
            : <p className="catalogue-empty">Aucun objet ne correspond.</p>
          : atlasFamilies.map(family => {
              const members = atlas.filter(e => e.family === family.id)
              if (!members.length) return null
              return <section key={family.id}>
                <h3 className="caption">{family.name} <span>{members.length}</span></h3>
                <div className="catalogue-grid">{members.map(entry =>
                  <button key={entry.id} type="button" className="catalogue-item" onClick={() => choose(entry)}>
                    <strong>{entry.name}</strong><small>{describe(entry)}</small>
                  </button>)}</div>
              </section>
            })}
      </div>
      <form method="dialog"><button className="mode">Fermer</button></form>
    </dialog>
  </>
}
