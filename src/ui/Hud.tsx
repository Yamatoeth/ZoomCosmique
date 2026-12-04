import { useEffect, useState } from 'react'
import { formatLength, formatScientific, niceLength } from '../core/units'
import { DEEP_MICRO_FROM, worldIndex, worlds } from '../core/worlds'
import { objects } from '../data/objects'
import { tourChapterAt, tourChapters, tourStops } from '../data/tour'
import { useScaleStore } from '../state/useScaleStore'
import { blackHoleFade } from '../scene/space/blackHole'
import { ScaleSlider } from './ScaleSlider'
import { SoundToggle } from './SoundToggle'
import { Credits } from './Credits'
import { Catalogue } from './Catalogue'
import { Layers } from './Layers'
import { SurveyLegend } from './SurveyLegend'
import { VisitBar } from './VisitBar'
import { visitTarget } from '../core/visitTargets'
import { Help } from './Help'
import { InfoCard } from './InfoCard'
import { Intro } from './Intro'
import { Subtitles } from './Subtitles'
import { useGuidedTour } from './useGuidedTour'
import { TimeControls } from './TimeControls'
import { useNarration } from './useNarration'

const comparisons = [
  ['quark', 'quark size limit', 'quark size limits'], ['proton', 'proton', 'protons'],
  ['uranium', 'uranium nucleus', 'uranium nuclei'], ['atome', 'hydrogen atom', 'hydrogen atoms'],
  ['globule', 'red blood cell', 'red blood cells'], ['cheveu', 'hair width', 'hair widths'],
  ['sable', 'grain of sand', 'grains of sand'], ['piece', '€1 coin diameter', '€1 coin diameters'],
  ['telephone', 'smartphone', 'smartphones'], ['humain', 'human height', 'human heights'],
  ['baleine', 'blue whale', 'blue whales'], ['terrain', 'soccer field length', 'soccer field lengths'],
  ['eiffel', 'Eiffel Tower height', 'Eiffel Tower heights'], ['everest', 'Everest height', 'Everest heights'],
  ['ouragan', 'hurricane diameter', 'hurricane diameters'], ['terre', 'Earth diameter', 'Earth diameters'],
  ['jupiter', 'Jupiter diameter', 'Jupiter diameters'], ['soleil', 'solar diameter', 'solar diameters'],
  ['heliosphere', 'heliosphere model diameter', 'heliosphere model diameters'], ['proxima-distance', 'Sun–Proxima distance', 'Sun–Proxima distances'],
  ['voielactee', 'Milky Way diameter', 'Milky Way diameters'], ['groupelocal', 'Local Group diameter', 'Local Group diameters'],
  ['laniakea', 'Laniakea diameter', 'Laniakea diameters'], ['univers', 'observable universe diameter', 'observable universe diameters'],
] as const
const references = comparisons.map(([id, singular, plural]) => ({
  singular, plural, size: id === 'terrain' ? 105 : objects.find(object => object.id === id)!.sizeMeters,
}))
const protonSize = objects.find(object => object.id === 'proton')!.sizeMeters
const prettyRatio = new Intl.NumberFormat('en-US', { maximumSignificantDigits: 2 })
const sizeComparison = 'Size comparison'

function ScaleReadout({ calibration }: { calibration: boolean }) {
  const exponent = useScaleStore(s => Math.round(s.L * 100) / 100)
  const [viewport, setViewport] = useState({ width: window.innerWidth, height: window.innerHeight })
  useEffect(() => {
    const main = document.querySelector('main')
    if (!main) return
    const measure = new ResizeObserver(([entry]) => {
      if (entry?.contentRect.height) {
        const { width, height } = entry.contentRect
        setViewport({ width, height })
      }
    })
    measure.observe(main)
    return () => measure.disconnect()
  }, [])
  const display = exponent.toLocaleString('en-US', { maximumFractionDigits: 2 })
  const visible = 10 ** exponent
  const maxBar = viewport.width <= 360 ? 35 : viewport.width <= 650 ? 48 : 145
  const reference = niceLength(visible * Math.min(.2, maxBar / viewport.height))
  const comparison = references.reduce((best, candidate) =>
    Math.abs(exponent - Math.log10(candidate.size * 2)) < Math.abs(exponent - Math.log10(best.size * 2)) ? candidate : best)
  const ratio = prettyRatio.format(visible / comparison.size)
  const protonRatio = protonSize / visible

  return <section className="readout" data-hud-block aria-label="Visible height">
    <div className="caption">Visible height</div>
    <div className="scale-measurement">
      <output className="scale-value" aria-live="off">≈ {formatLength(visible)}</output>
      <span className="scale-exponent" role="math" aria-label={`10 to the power of ${display} meters`}>
        10<sup>{display}</sup> m
      </span>
    </div>
    {!calibration && <div className="comparison">
      {exponent < DEEP_MICRO_FROM
        ? `A proton is ≈ ${protonRatio >= 1e4 ? formatScientific(protonRatio) : prettyRatio.format(protonRatio)}× wider`
        : `≈ ${ratio} ${ratio === '1' ? comparison.singular : comparison.plural}`}
    </div>}
    <div className="scale-bar" aria-hidden="true">
      <span style={{ width: `${reference / visible * viewport.height}px` }} /><em>{formatLength(reference)}</em>
    </div>
  </section>
}

function TourControls() {
  const index = useScaleStore(s => s.tourIndex)
  const paused = useScaleStore(s => s.tourPaused)
  const seek = useScaleStore(s => s.seekTourStop)
  const toggle = useScaleStore(s => s.toggleTourPause)
  const current = tourChapterAt(index)
  const stopName = objects.find(o => o.id === tourStops[index]!.id)!.name
  return <section className="tour-controls" aria-label="Tour controls" data-hud-block>
    <div className="chapters" style={{ gridTemplateColumns: `repeat(${tourChapters.length}, minmax(0, 1fr))` }} role="progressbar" aria-label="Tour progress" aria-valuemin={1}
      aria-valuemax={tourStops.length} aria-valuenow={index + 1} aria-valuetext={`${tourStops[index]!.narration === 'sagittarius-a' ? sizeComparison : current.name}, stop ${index + 1} of ${tourStops.length}`}>
      {tourChapters.map(chapter => {
        const fill = Math.max(0, Math.min(1, (index + 1 - chapter.start) / chapter.count))
        return <span key={chapter.start} className={chapter === current ? 'chapter current' : 'chapter'} style={{ color: chapter.color }}>
          <span className="chapter-track"><i style={{ width: `${fill * 100}%` }} /></span>
          <span className="chapter-name">{chapter.short}</span>
        </span>
      })}
    </div>
    <div className="tour-actions">
      <div className="tour-stop"><span className="caption">{index + 1} / {tourStops.length}</span><strong title={stopName}>{stopName}</strong></div>
      <button type="button" className="mode icon-button" disabled={index === 0} onClick={() => seek(index - 1)} aria-label="Previous stop">‹</button>
      <button type="button" className="mode icon-button" onClick={toggle} aria-label={paused ? 'Resume tour' : 'Pause tour'}>
        <span aria-hidden="true">{paused ? '▶' : 'Ⅱ'}</span>
      </button>
      <button type="button" className="mode icon-button" disabled={index === tourStops.length - 1} onClick={() => seek(index + 1)} aria-label="Next stop">›</button>
    </div>
  </section>
}

export function Hud({ calibration, skipIntro = false }: { calibration: boolean; skipIntro?: boolean }) {
  // During a visit the world is the visited object's, whatever the scale.
  const world = useScaleStore(s => {
    const target = s.visit && s.visitWeight > .5 ? visitTarget(s.visit.id) : null
    const index = target ? (target.solarSystem ? 3 : worldIndex(Math.max(target.scale + 2, 14))) : worldIndex(s.L)
    return worlds[index]!
  })
  const comparingSizes = useScaleStore(s => !s.visit && blackHoleFade(s.L) > 0)
  const worldName = comparingSizes ? sizeComparison : world.name
  const touring = useScaleStore(s => s.touring)
  const setTouring = useScaleStore(s => s.setTouring)
  const narration = useNarration(!calibration)
  useGuidedTour(!calibration, narration.controls)

  return <div className="hud">
    <header className="hud-header" data-hud-block>
      <div className="hud-identity">
        <div className="brand"><span aria-hidden="true" className="brand-mark" /><h1>Tiny to Cosmic</h1></div>
        {!calibration && <div className="world-indicator" role="status"><span key={worldName}>
          <i aria-hidden="true" style={{ backgroundColor: world.color }} />{worldName}
        </span></div>}
      </div>
      <nav aria-label="Controls">
        {!calibration && <button type="button" className="mode tour-button" aria-pressed={touring}
          aria-label={touring ? 'End tour' : 'Guided tour'} onClick={() => setTouring(!touring)}>
          <span aria-hidden="true">{touring ? '■' : '▶'}</span>
          <span className="tour-label">{touring ? 'End tour' : 'Guided tour'}</span>
          <span className="tour-label-short" aria-hidden="true">{touring ? 'End' : 'Tour'}</span>
        </button>}
        {!calibration && <Catalogue />}
        {!calibration && <Layers />}
        {!calibration && <SoundToggle narration={narration} />}
        <Help calibration={calibration} />
        <Credits />
        {calibration && <a className="mode calibration-link" aria-label="Explore" href="?">
          Explore <span aria-hidden="true">↗</span>
        </a>}
      </nav>
    </header>
    {!calibration && <div className="hud-status"><VisitBar /></div>}
    <div className="hud-stage">
      <div className="viewport" aria-hidden="true"><i /><i /><i /><i /></div>
      {!calibration && <SurveyLegend />}
    </div>
    {!calibration && !skipIntro && <Intro />}
    {!calibration && <ScaleSlider />}
    {!calibration && <InfoCard />}
    {!calibration && <Subtitles text={narration.text} />}
    <footer className="hud-footer">
      <ScaleReadout calibration={calibration} />
      {!calibration && <TimeControls />}
      {touring && <TourControls />}
    </footer>
  </div>
}
