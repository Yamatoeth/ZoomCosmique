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
 * by family, and entry points into surveys. Opens with the button, « / » or Ctrl+K.
 */
export function Catalogue() {
  const dialog = useRef<HTMLDialogElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const content = useRef<HTMLDivElement>(null)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const [galactic, setGalactic] = useState<AtlasEntry[]>([])
  const [desi, setDesi] = useState<AtlasEntry[]>([])
  const [match, setMatch] = useState<AtlasEntry | null>(null)
  const [galacticStatus, setGalacticStatus] = useState('')
  const [desiStatus, setDesiStatus] = useState('')
  const [limits, setLimits] = useState<Partial<Record<AtlasFamily, number>>>({})
  const listed = useMemo(() => [...galactic, ...desi], [galactic, desi])
  const browsingFamilies = desi.length
    ? [...atlasFamilies.filter(family => family.id === 'desi-galaxy' || family.id === 'desi-quasar'),
      ...atlasFamilies.filter(family => family.id !== 'desi-galaxy' && family.id !== 'desi-quasar')]
    : atlasFamilies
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

  const open = (focusSearch: boolean) => {
    dialog.current?.showModal()
    setQuery('')
    setActive(0)
    setMatch(null)
    setLimits({})
    content.current?.scrollTo(0, 0)
    setGalacticStatus('Loading galactic objects…')
    void loadGalacticObjects().then(entries => {
      setGalactic(entries.map(fromSurveyObject))
      setGalacticStatus('')
    }).catch(() => setGalacticStatus('Galactic catalogs are temporarily unavailable.'))
    if (focusSearch) input.current?.focus()
  }
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      const typing = event.target instanceof HTMLElement && event.target.closest('input, textarea, [contenteditable]')
      if (document.querySelector('dialog[open]') || typing) return
      if (event.key === '/' || (event.key.toLowerCase() === 'k' && (event.ctrlKey || event.metaKey))) {
        event.preventDefault()
        open(true)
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
      content.current?.scrollTo(0, 0)
    }).catch(() => setDesiStatus('DESI profiles are temporarily unavailable.'))
  }

  return <>
    <button type="button" className="mode catalogue-button" aria-haspopup="dialog"
      onClick={event => open(event.detail === 0 || !window.matchMedia('(pointer: coarse)').matches)} aria-keyshortcuts="/ Control+K">
      <span aria-hidden="true">⌕</span>Catalog
    </button>
    <dialog className="credits catalogue" ref={dialog} aria-labelledby="catalogue-title">
      <div className="catalogue-heading">
        <h2 id="catalogue-title">Catalog</h2>
        <form method="dialog"><button className="mode">Close</button></form>
      </div>
      <input ref={input} type="search" className="catalogue-search" placeholder="Search by name or DESI ID…"
        aria-label="Search for an object" value={query} aria-controls="catalogue-results"
        onChange={e => { setQuery(e.target.value); setActive(0); setMatch(null); content.current?.scrollTo(0, 0) }}
        onKeyDown={e => {
          if (results.length && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
            e.preventDefault()
            const next = Math.max(0, Math.min(results.length - 1, active + (e.key === 'ArrowDown' ? 1 : -1)))
            setActive(next)
            content.current?.querySelectorAll('[role=option]')[next]?.scrollIntoView({ block: 'nearest' })
          }
          if (e.key === 'Enter' && results[active]) {
            // Without this, the key would also press the Catalog button that regains focus.
            e.preventDefault()
            const entry = results[active]!
            setTimeout(() => choose(entry), 0)
          }
        }} />
      <div id="catalogue-results" className="catalogue-results" ref={content}
        role={query.trim() ? 'listbox' : undefined} aria-label={query.trim() ? 'Search results' : undefined}>
        {query.trim()
          ? results.length
            ? results.map((entry, i) => <button key={entry.id} type="button" role="option" aria-selected={i === active}
                className="catalogue-item" onMouseEnter={() => setActive(i)} onClick={() => choose(entry)}>
                <strong>{entry.name}</strong>
                <small>{atlasFamilies.find(f => f.id === entry.family)!.name} · {describe(entry)}</small>
              </button>)
            : <p className="catalogue-empty">No matching objects.</p>
          : browsingFamilies.map(family => {
              const members = [...atlas, ...listed].filter(e => e.family === family.id)
              if (!members.length) return null
              const limit = limits[family.id] ?? (family.id === 'pulsar' || family.id === 'snr' || family.id === 'exoplanet' ? 12 : members.length)
              return <section key={family.id}>
                <h3 className="caption">{family.name} <span>{members.length}</span></h3>
                <div className="catalogue-grid">{members.slice(0, limit).map(entry =>
                  <button key={entry.id} type="button" className="catalogue-item" onClick={() => choose(entry)}>
                    <strong>{entry.name}</strong><small>{describe(entry) || 'Sky position'}</small>
                  </button>)}</div>
                {members.length > limit && <button type="button" className="mode" onClick={() =>
                  setLimits(value => ({ ...value, [family.id]: limit + 24 }))}>Show more {family.id === 'pulsar' ? 'pulsars' : family.id === 'exoplanet' ? 'systems' : 'remnants'}</button>}
              </section>
            })}
      </div>
      {!query.trim() && <div className="catalogue-destinations">
        <button type="button" className="mode" onClick={exploreDesi}>Explore the DESI survey</button>
        {!desi.length && <button type="button" className="mode" onClick={showDesiExamples}>Browse DESI profiles</button>}
      </div>}
      {(galacticStatus || desiStatus) && <p className="catalogue-status" role="status">{[galacticStatus, desiStatus].filter(Boolean).join(' ')}</p>}
    </dialog>
  </>
}
