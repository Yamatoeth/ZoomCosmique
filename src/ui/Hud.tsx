import { useEffect, useState } from 'react'
import { formatLength, formatScientific, niceLength } from '../core/units'
import { DEEP_MICRO_FROM, worldIndex, worlds } from '../core/worlds'
import { objects } from '../data/objects'
import { tourStops } from '../data/tour'
import { useScaleStore } from '../state/useScaleStore'
import { ScaleSlider } from './ScaleSlider'
import { SoundToggle } from './SoundToggle'
import { Credits } from './Credits'
import { Catalogue } from './Catalogue'
import { VisitBar } from './VisitBar'
import { visitTarget } from '../core/visitTargets'
import { Help } from './Help'
import { InfoCard } from './InfoCard'
import { Intro } from './Intro'
import { Subtitles } from './Subtitles'
import { useGuidedTour } from './useGuidedTour'
import { useNarration } from './useNarration'

const comparisons = [
  ['quark', 'limite de taille d’un quark', 'limites de taille d’un quark'], ['proton', 'proton', 'protons'],
  ['uranium', 'noyau d’uranium', 'noyaux d’uranium'], ['atome', 'atome d’hydrogène', 'atomes d’hydrogène'],
  ['globule', 'globule rouge', 'globules rouges'], ['cheveu', 'épaisseur de cheveu', 'épaisseurs de cheveu'],
  ['sable', 'grain de sable', 'grains de sable'], ['piece', 'diamètre de pièce d’un euro', 'diamètres de pièce d’un euro'],
  ['telephone', 'smartphone', 'smartphones'], ['humain', 'taille humaine', 'tailles humaines'],
  ['baleine', 'baleine bleue', 'baleines bleues'], ['terrain', 'longueur de terrain de foot', 'terrains de foot en longueur'],
  ['eiffel', 'hauteur de Tour Eiffel', 'hauteurs de Tour Eiffel'], ['everest', 'hauteur d’Everest', 'hauteurs d’Everest'],
  ['ouragan', 'diamètre d’ouragan', 'diamètres d’ouragan'], ['terre', 'diamètre terrestre', 'Terres de diamètre'],
  ['jupiter', 'diamètre de Jupiter', 'diamètres de Jupiter'], ['soleil', 'diamètre solaire', 'diamètres solaires'],
  ['heliosphere', 'diamètre du modèle d’héliosphère', 'diamètres du modèle d’héliosphère'], ['proxima-distance', 'distance Soleil–Proxima', 'distances Soleil–Proxima'],
  ['voielactee', 'diamètre de Voie lactée', 'diamètres de Voie lactée'], ['groupelocal', 'diamètre du Groupe local', 'diamètres du Groupe local'],
  ['laniakea', 'diamètre de Laniakea', 'diamètres de Laniakea'], ['univers', 'diamètre observable', 'diamètres observables'],
] as const
const references = comparisons.map(([id, singular, plural]) => ({
  singular, plural, size: id === 'terrain' ? 105 : objects.find(object => object.id === id)!.sizeMeters,
}))
const protonSize = objects.find(object => object.id === 'proton')!.sizeMeters
const prettyRatio = new Intl.NumberFormat('fr-FR', { maximumSignificantDigits: 2 })
const chapters = worlds.map((_, chapter) => tourStops.filter(stop => worldIndex(stop.scale) === chapter).length)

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
  const display = exponent.toLocaleString('fr-FR', { maximumFractionDigits: 2 })
  const visible = 10 ** exponent
  const maxBar = viewport.width <= 360 ? 35 : viewport.width <= 650 ? 48 : 145
  const reference = niceLength(visible * Math.min(.2, maxBar / viewport.height))
  const comparison = references.reduce((best, candidate) =>
    Math.abs(exponent - Math.log10(candidate.size * 2)) < Math.abs(exponent - Math.log10(best.size * 2)) ? candidate : best)
  const ratio = visible / comparison.size
  const protonRatio = protonSize / visible

  return <section className="readout" data-hud-block aria-label="Hauteur visible">
    <div className="caption">Hauteur visible</div>
    <output className="scale-value" aria-live="off" aria-label={`10 puissance ${display} mètres`}>
      10<sup>{display}</sup> <small>m</small>
    </output>
    <div className="equivalent">≈ {formatLength(visible)}</div>
    {!calibration && <div className="comparison">
      {exponent < DEEP_MICRO_FROM
        ? `≈ ${protonRatio >= 1e4 ? formatScientific(protonRatio) : prettyRatio.format(protonRatio)} fois plus petit que le diamètre d’un proton`
        : `≈ ${prettyRatio.format(ratio)} ${ratio < 2 ? comparison.singular : comparison.plural}`}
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
  const chapter = worldIndex(tourStops[index]!.scale)
  const world = worlds[chapter]!
  const stopName = objects.find(o => o.id === tourStops[index]!.id)!.name
  return <section className="tour-controls" aria-label="Contrôles de la visite" data-hud-block>
    <div className="chapters" role="progressbar" aria-label="Progression de la visite" aria-valuemin={1}
      aria-valuemax={tourStops.length} aria-valuenow={index + 1} aria-valuetext={`${world.name}, arrêt ${index + 1} sur ${tourStops.length}`}>
      {worlds.map((world, i) => {
        const start = chapters.slice(0, i).reduce((sum, count) => sum + count, 0)
        const fill = Math.max(0, Math.min(1, (index + 1 - start) / chapters[i]!))
        return <span key={world.name} className={i === chapter ? 'chapter current' : 'chapter'} style={{ color: world.color }}>
          <span className="chapter-track"><i style={{ width: `${fill * 100}%` }} /></span>
          <span className="chapter-name">{world.short}</span>
        </span>
      })}
    </div>
    <div className="tour-actions">
      <div className="tour-stop"><span className="caption">{index + 1} / {tourStops.length}</span><strong title={stopName}>{stopName}</strong></div>
      <button type="button" className="mode icon-button" disabled={index === 0} onClick={() => seek(index - 1)} aria-label="Arrêt précédent">‹</button>
      <button type="button" className="mode icon-button" onClick={toggle} aria-label={paused ? 'Reprendre la visite' : 'Mettre en pause'}>
        <span aria-hidden="true">{paused ? '▶' : 'Ⅱ'}</span>
      </button>
      <button type="button" className="mode icon-button" disabled={index === tourStops.length - 1} onClick={() => seek(index + 1)} aria-label="Arrêt suivant">›</button>
    </div>
  </section>
}

export function Hud({ calibration }: { calibration: boolean }) {
  // During a visit the world is the visited object's, whatever the scale.
  const world = useScaleStore(s => {
    const target = s.visit && s.visitWeight > .5 ? visitTarget(s.visit.id) : null
    const index = target ? (target.solarSystem ? 3 : worldIndex(Math.max(target.scale + 2, 14))) : worldIndex(s.L)
    return worlds[index]!
  })
  const touring = useScaleStore(s => s.touring)
  const setTouring = useScaleStore(s => s.setTouring)
  const [hint, setHint] = useState(false)
  const narration = useNarration(!calibration)
  useGuidedTour(!calibration, narration.controls)

  const showHint = () => {
    try {
      if (localStorage.getItem('zoom-cosmique-hint')) return
      localStorage.setItem('zoom-cosmique-hint', '1')
    } catch { /* The hint still works with storage disabled. */ }
    if (!useScaleStore.getState().touring) setHint(true)
  }
  useEffect(() => {
    if (!hint) return
    const dismiss = () => setHint(false)
    const timeout = window.setTimeout(dismiss, 6500)
    const unsubscribe = useScaleStore.subscribe((state, previous) => {
      if (state.targetL !== previous.targetL || state.touring) dismiss()
    })
    return () => { window.clearTimeout(timeout); unsubscribe() }
  }, [hint])

  return <div className="hud">
    <header className="hud-header" data-hud-block>
      <div className="hud-identity">
        <div className="brand"><span aria-hidden="true" className="brand-mark" /><h1>Zoom Cosmique</h1></div>
        {!calibration && <div className="world-indicator" role="status"><span key={world.name} style={{ color: world.color }}>
          <i aria-hidden="true" />{world.name}
        </span></div>}

      </div>
      <nav aria-label="Commandes">
        {!calibration && <SoundToggle narration={narration} />}
        {!calibration && <button type="button" className="mode tour-button" aria-pressed={touring}
          onClick={() => setTouring(!touring)}>
          <span aria-hidden="true">{touring ? '■' : '▶'}</span>{touring ? 'Arrêter la visite' : 'Visite guidée'}
        </button>}
        {!calibration && <Catalogue />}
        <Help calibration={calibration} />
        <Credits />
        {calibration && <a className="mode calibration-link" aria-label="Explorer" href="?">
          Explorer <span aria-hidden="true">↗</span>
        </a>}
      </nav>
    </header>
    {!calibration && <div className="hud-status"><VisitBar /></div>}
    <div className="hud-stage">
      <div className="viewport" aria-hidden="true"><i /><i /><i /><i /></div>
      {!calibration && <ScaleSlider />}
      {hint && !touring && <div className="first-hint" data-hud-block>
        <span className="desktop">Molette pour zoomer, glisser pour tourner</span>
        <span className="touch">Pincer pour zoomer, glisser pour tourner</span>
      </div>}
    </div>
    {!calibration && <InfoCard />}
    {!calibration && <Subtitles text={narration.text} />}
    <footer className="hud-footer">
      <ScaleReadout calibration={calibration} />
      {touring && <TourControls />}
    </footer>
    {!calibration && <Intro onStart={showHint} />}
  </div>
}
