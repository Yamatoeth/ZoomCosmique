import { useEffect, useMemo, useRef, useState } from 'react'
import { formatLength } from '../core/units'
import { openDesiView } from '../core/desiView'
import { atlas, atlasFamilies, fromSurveyObject, searchAtlas, type AtlasEntry, type AtlasFamily } from '../data/atlas'
import { LY } from '../data/cosmos'
import { desiExamples, findDesiObject, loadDesi, loadGalacticObjects } from '../data/surveyObjects'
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
  const [galactic, setGalactic] = useState<AtlasEntry[]>([])
  const [desi, setDesi] = useState<AtlasEntry[]>([])
  const [match, setMatch] = useState<AtlasEntry | null>(null)
  const [galacticStatus, setGalacticStatus] = useState('')
  const [desiStatus, setDesiStatus] = useState('')
  const [limits, setLimits] = useState<Partial<Record<AtlasFamily, number>>>({})
  const hidden = useScaleStore(s => s.hiddenFamilies)
  const toggleFamily = useScaleStore(s => s.toggleFamily)
  const showPlanetOrbits = useScaleStore(s => s.showPlanetOrbits)
  const togglePlanetOrbits = useScaleStore(s => s.togglePlanetOrbits)
  const showSmallBodyOrbits = useScaleStore(s => s.showSmallBodyOrbits)
  const toggleSmallBodyOrbits = useScaleStore(s => s.toggleSmallBodyOrbits)
  const listed = useMemo(() => [...galactic, ...desi], [galactic, desi])
  const results = useMemo(() => {
    const hits = searchAtlas(query, listed).slice(0, 40)
    return match && !hits.some(hit => hit.id === match.id) ? [match, ...hits].slice(0, 40) : hits
  }, [query, listed, match])

  useEffect(() => {
    const target = query.trim().replace(/^DESI\s+/i, '')
    if (!/^\d{12,19}$/.test(target)) return
    let current = true
    void findDesiObject(target).then(value => {
      if (current && value) setMatch(fromSurveyObject(value))
    }).catch(() => {
      if (current) setDesiStatus('DESI search is temporarily unavailable.')
    })
    return () => { current = false }
  }, [query])

  const open = () => {
    dialog.current?.showModal()
    setQuery('')
    setActive(0)
    setMatch(null)
    setLimits({})
    setGalacticStatus('Loading galactic objects…')
    void loadGalacticObjects().then(entries => {
      setGalactic(entries.map(fromSurveyObject))
      setGalacticStatus('')
    }).catch(() => setGalacticStatus('Galactic catalogs are temporarily unavailable.'))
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
    entry.distanceLy ? `at ${formatLength(entry.distanceLy * LY)}` : null]
    .filter(Boolean).join(' · ')
  const exploreDesi = () => {
    setDesiStatus('Loading the DESI survey…')
    void loadDesi().then(() => {
      setDesiStatus('')
      if (!dialog.current?.open) return
      openDesiView()
      dialog.current.close()
    }).catch(() => setDesiStatus('The DESI survey is temporarily unavailable.'))
  }
  const showDesiExamples = () => {
    setDesiStatus('Loading DESI profiles…')
    setQuery('')
    setMatch(null)
    void desiExamples().then(entries => {
      setDesi(entries.map(fromSurveyObject))
      setDesiStatus('')
    }).catch(() => setDesiStatus('DESI profiles are temporarily unavailable.'))
  }

  return <>
    <button type="button" className="mode catalogue-button" aria-haspopup="dialog" onClick={open} aria-keyshortcuts="/ Control+K">
      <span aria-hidden="true">⌕</span>Catalog
    </button>
    <dialog className="credits catalogue" ref={dialog} aria-labelledby="catalogue-title">
      <h2 id="catalogue-title">Catalog</h2>
      <input ref={input} type="search" className="catalogue-search" placeholder="Search by name or DESI ID…"
        aria-label="Search for an object" value={query} aria-controls="catalogue-results"
        onChange={e => { setQuery(e.target.value); setActive(0); setMatch(null) }}
        onKeyDown={e => {
          if (e.key === 'ArrowDown') { e.preventDefault(); setActive(i => Math.min(results.length - 1, i + 1)) }
          if (e.key === 'ArrowUp') { e.preventDefault(); setActive(i => Math.max(0, i - 1)) }
          if (e.key === 'Enter' && results[active]) {
            // Without this, the key would also press the Catalog button that regains focus.
            e.preventDefault()
            const entry = results[active]!
            setTimeout(() => choose(entry), 0)
          }
        }} />
      <fieldset className="catalogue-filters">
        <legend className="caption">Show in the scene</legend>
        <label><input type="checkbox" checked={showPlanetOrbits} onChange={togglePlanetOrbits} />Planet orbits</label>
        <label><input type="checkbox" checked={showSmallBodyOrbits} onChange={toggleSmallBodyOrbits} />Small-body orbits</label>
        {atlasFamilies.filter(f => f.filter).map(f => <label key={f.id}>
          <input type="checkbox" checked={!hidden.includes(f.id)} onChange={() => toggleFamily(f.id)} />{f.name}
        </label>)}
      </fieldset>
      <div className="catalogue-filters">
        <button type="button" className="mode" onClick={exploreDesi}>Explore the DESI survey</button>
        {!desi.length && <button type="button" className="mode" onClick={showDesiExamples}>Browse DESI profiles</button>}
      </div>
      {(galacticStatus || desiStatus) && <p className="catalogue-empty" role="status">{[galacticStatus, desiStatus].filter(Boolean).join(' ')}</p>}
      <div id="catalogue-results" className="catalogue-results" role="listbox" aria-label="Results">
        {query.trim()
          ? results.length
            ? results.map((entry, i) => <button key={entry.id} type="button" role="option" aria-selected={i === active}
                className="catalogue-item" onMouseEnter={() => setActive(i)} onClick={() => choose(entry)}>
                <strong>{entry.name}</strong>
                <small>{atlasFamilies.find(f => f.id === entry.family)!.name} · {describe(entry)}</small>
              </button>)
            : <p className="catalogue-empty">No matching objects.</p>
          : atlasFamilies.map(family => {
              const members = [...atlas, ...listed].filter(e => e.family === family.id)
              if (!members.length) return null
              const limit = limits[family.id] ?? (family.id === 'pulsar' || family.id === 'snr' ? 12 : members.length)
              return <section key={family.id}>
                <h3 className="caption">{family.name} <span>{members.length}</span></h3>
                <div className="catalogue-grid">{members.slice(0, limit).map(entry =>
                  <button key={entry.id} type="button" className="catalogue-item" onClick={() => choose(entry)}>
                    <strong>{entry.name}</strong><small>{describe(entry) || 'Sky position'}</small>
                  </button>)}</div>
                {members.length > limit && <button type="button" className="mode" onClick={() =>
                  setLimits(value => ({ ...value, [family.id]: limit + 24 }))}>Show more {family.id === 'pulsar' ? 'pulsars' : 'remnants'}</button>}
              </section>
            })}
      </div>
      <form method="dialog"><button className="mode">Close</button></form>
    </dialog>
  </>
}
