import { useMemo, useRef, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { formatLength, formatScientific } from '../core/units'
import { atlasEntry, fromSurveyObject, searchAtlas, type AtlasEntry } from '../data/atlas'
import { comparisonMeasurement, type ComparisonMeasurement } from '../data/measurements'
import { loadGalacticObjects } from '../data/surveyObjects'
import { useScaleStore } from '../state/useScaleStore'

// At 16:1 the smaller mark is still about eight CSS pixels wide on a phone.
const sameScaleLimit = 16
const suggestions = ['terre', 'jupiter', 'lune', 'atome', 'planck', 'univers']
const asMeasurement = (entry: AtlasEntry | null) => entry && comparisonMeasurement(entry)
const examples = suggestions.map(id => asMeasurement(atlasEntry(id))).filter(item => item !== null)
const valueLabel = (item: ComparisonMeasurement) => `${item.prefix ?? ''}${formatLength(item.meters)}`

function LogRuler({ pair }: { pair: readonly [ComparisonMeasurement, ComparisonMeasurement] }) {
  const exponents = pair.map(item => Math.log10(item.meters))
  const lower = Math.floor(Math.min(...exponents))
  const upper = Math.ceil(Math.max(...exponents))
  const step = Math.ceil((upper - lower) / 5)
  const ticks = Array.from({ length: Math.floor((upper - lower) / step) + 1 }, (_, index) => lower + index * step)
  if (upper - ticks.at(-1)! >= step * .7) ticks.push(upper)
  const place = (exponent: number) => ({ left: `${(exponent - lower) / (upper - lower) * 100}%` })

  return <figure className="compare-figure">
    <figcaption>Logarithmic ruler <span>Each power of ten multiplies the length by 10.</span></figcaption>
    <div className="compare-ruler" aria-hidden="true">
      {ticks.map(exponent => <span className="compare-tick" key={exponent} style={place(exponent)}>
        <span>10<sup>{exponent}</sup></span>
      </span>)}
      {pair.map((item, index) => <span className={`compare-pin compare-color-${index}`} key={item.id} style={place(exponents[index]!)}>
        {index === 0 ? 'A' : 'B'}
      </span>)}
      <span className="compare-ruler-unit">meters</span>
    </div>
  </figure>
}

function ComparisonResult({ first, second }: { first: ComparisonMeasurement; second: ComparisonMeasurement }) {
  const pair = [first, second] as const
  const larger = first.meters >= second.meters ? first : second
  const smaller = larger === first ? second : first
  const ratio = larger.meters / smaller.meters
  const ratioText = ratio < 1e6 ? ratio.toLocaleString('en-US', { maximumSignificantDigits: 3 }) : formatScientific(ratio)
  const discs = pair.every(item => item.round)

  return <div className="compare-result">
    <dl className="compare-values">
      {pair.map((item, index) => <div className={`compare-color-${index}`} key={item.id}>
        <dt><span className="compare-key" aria-hidden="true">{index === 0 ? 'A' : 'B'}</span>{item.name}</dt>
        <dd><span>{item.label}</span><strong>{valueLabel(item)}</strong></dd>
      </div>)}
    </dl>
    <p className="compare-ratio" role="status" tabIndex={-1}>
      {ratio === 1 ? 'The listed lengths are equal (1×).' : <>
        <strong>≈ {ratioText}×</strong> <span>{larger.name}’s listed length compared with {smaller.name}’s.</span>
      </>}
    </p>
    {ratio > sameScaleLimit ? <LogRuler pair={pair} /> : <figure className="compare-figure">
      <figcaption>Same scale <span>{discs ? 'The circles represent body diameters.' : 'The lines represent the listed lengths.'}</span></figcaption>
      <div className={`compare-linear${discs ? ' compare-discs' : ''}`} aria-hidden="true">
        {pair.map((item, index) => <div className={`compare-lane compare-color-${index}`} key={item.id}>
          <span style={{ '--length': `${item.meters / larger.meters * 100}%` } as CSSProperties} />
        </div>)}
      </div>
    </figure>}
  </div>
}

export function Compare({ first }: { first: ComparisonMeasurement }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const pausedTour = useRef<number | null>(null)
  const [picked, setPicked] = useState<ComparisonMeasurement | null>(null)
  const [query, setQuery] = useState('')
  const [survey, setSurvey] = useState<AtlasEntry[]>([])
  const [surveyError, setSurveyError] = useState(false)
  const results = useMemo(() => (query.trim()
    ? searchAtlas(query, survey).map(asMeasurement).filter(item => item !== null)
    : examples).filter(item => item.id !== first.id).slice(0, 7), [first.id, query, survey])

  const open = () => {
    setPicked(null)
    setQuery('')
    setSurveyError(false)
    const state = useScaleStore.getState()
    if (state.touring && !state.tourPaused) {
      pausedTour.current = state.tourRevision
      state.toggleTourPause()
    }
    dialog.current?.showModal()
    input.current?.focus()
    void loadGalacticObjects().then(entries => {
      setSurvey(entries.filter(item => item.sizeLy !== undefined).map(fromSurveyObject))
    }).catch(() => setSurveyError(true))
  }
  const close = () => {
    const state = useScaleStore.getState()
    if (state.touring && state.tourPaused && state.tourRevision === pausedTour.current) state.toggleTourPause()
    pausedTour.current = null
    trigger.current?.focus()
  }
  const pick = (item: ComparisonMeasurement) => {
    setPicked(item)
    dialog.current?.scrollTo({ top: 0 })
    requestAnimationFrame(() => dialog.current?.querySelector<HTMLElement>('.compare-ratio')?.focus())
  }

  return <>
    <button ref={trigger} type="button" className="mode compare-trigger" aria-haspopup="dialog" onClick={open}>Compare with…</button>
    {createPortal(<dialog ref={dialog} className="compare-dialog" aria-label="Compare sizes" onClose={close}>
      <div className="compare-header">
        <h2>Compare sizes</h2>
        <form method="dialog"><button className="mode">Close</button></form>
      </div>
      {picked ? <>
        <ComparisonResult first={first} second={picked} />
        <button type="button" className="mode" onClick={() => {
          setPicked(null)
          setQuery('')
          requestAnimationFrame(() => input.current?.focus())
        }}>Choose another object</button>
      </> : <>
        <p className="compare-origin"><span>Comparing with</span> <strong>{first.name}</strong> · {first.label.toLowerCase()} {valueLabel(first)}</p>
        <form onSubmit={event => {
          event.preventDefault()
          if (results[0]) pick(results[0])
        }}>
          <input ref={input} className="catalogue-search" type="search" aria-label="Find a second object"
            placeholder="Search for a second object…" value={query} onChange={event => setQuery(event.target.value)} />
        </form>
        {surveyError && <p className="compare-empty" role="status">Survey objects are unavailable. You can still search the main catalog.</p>}
        {results.length ? <ul className="compare-options" aria-label={query.trim() ? 'Search results' : 'Suggested objects'}>
          {results.map(item => <li key={item.id}><button type="button" className="compare-option" onClick={() => pick(item)}>
            <strong>{item.name}</strong>
            <span>{item.label} · {valueLabel(item)}</span>
          </button></li>)}
        </ul> : <p className="compare-empty" role="status">No other objects with a comparable size match this search.</p>}
      </>}
    </dialog>, document.body)}
  </>
}
