import { useEffect } from 'react'
import { formatLength, formatYears } from '../core/units'
import { LY } from '../data/cosmos'
import { objects } from '../data/objects'
import { m87, sagittarius } from '../data/blackHoles'
import { frameScale, useScaleStore } from '../state/useScaleStore'
import { atlasEntry } from '../data/atlas'
import { relatedCosmicVisits } from '../data/cosmicFeatures'
import { observationPhotos, photoRights, type CatalogPhoto } from '../data/observationPhotos'
import { microDiagrams, type MicroDiagram } from '../data/microDiagrams'
import { isVisitable } from '../core/visitTargets'

const captions = { ground: 'Terrestrial landmark', space: 'Celestial body', micro: 'Microscopic world', cosmic: 'Cosmic structure' }

const measure: Record<string, string> = {
  ant: 'Length', bacterium: 'Length', tardigrade: 'Length', hair: 'Thickness', sand: 'Size', coin: 'Diameter',
  human: 'Height', giraffe: 'Height', sequoia: 'Height', eiffel: 'Height', burj: 'Height', everest: 'Altitude',
  whale: 'Length', trex: 'Length', diplodocus: 'Length', plane: 'Length', station: 'Span', hurricane: 'Diameter',
  atom: 'Two Bohr radii', xray: 'Wavelength', gamma: 'Wavelength',
  voyager: 'Reference distance from the Sun', sedna: 'Aphelion distance', 'proxima-distance': 'Distance',
  hand: 'Length', phone: 'Height', stadium: 'Major axis', city: 'Extent',
}

function PhotoFigure({ path, photo }: { path: string; photo: CatalogPhoto }) {
  const rights = photoRights[photo.rights ?? 'ccBy']
  return <figure className="info-photo">
    <img src={`${import.meta.env.BASE_URL}photos/${path}.webp`} alt={photo.alt} decoding="async" />
    <figcaption>
      {photo.note && <strong className="info-photo-note">{photo.note}</strong>}
      <a href={photo.url} target="_blank" rel="noreferrer">{photo.credit}</a>
      {' · Resized image · '}
      <a href={rights.url} target="_blank" rel="noreferrer">{rights.label}</a>
    </figcaption>
  </figure>
}

function DiagramFigure({ id, diagram }: { id: string; diagram: MicroDiagram }) {
  const url = `${import.meta.env.BASE_URL}photos/schemas/${id}.webp`
  return <figure className="info-photo info-diagram">
    <img src={url} alt={diagram.alt} decoding="async" />
    <figcaption>
      <strong className="info-photo-note">{diagram.note}</strong>
      <a href={url} target="_blank" rel="noreferrer">Enlarge diagram</a>
      {diagram.reference && <> · <a href={diagram.reference} target="_blank" rel="noreferrer">Reference</a></>}
    </figcaption>
  </figure>
}

export function InfoCard() {
  const selected = useScaleStore(s => s.selected)
  const select = useScaleStore(s => s.select)
  const object = objects.find(o => o.id === selected)
  const entry = atlasEntry(selected)
  const photo = entry?.card?.photo ?? (selected ? observationPhotos[selected] : undefined)
  const diagram = object?.layer === 'micro' ? microDiagrams[object.id] : undefined
  const visitable = selected ? isVisitable(selected) : false
  const destination = selected && !visitable ? frameScale(selected) : null
  const canFrame = useScaleStore(s => visitable
    ? s.visit?.id !== selected || s.leaving
    : destination !== null && Math.abs(s.L - destination) > .14 && Math.abs(s.targetL - destination) > .035)
  const visiting = useScaleStore(s => Boolean(selected && s.visit?.id === selected && !s.leaving))
  const visitTo = useScaleStore(s => s.visitTo)
  const leaveVisit = useScaleStore(s => s.leaveVisit)
  const go = () => visitable && selected ? visitTo(selected) : object && select(object.id, true)

  useEffect(() => {
    if (!object) return
    const initialTarget = useScaleStore.getState().targetL
    const marker = object.id === sagittarius.id ? sagittarius.marker : object.id === m87.id ? m87.marker : null
    const scale = Math.log10(object.sizeMeters)
    return useScaleStore.subscribe((state, previous) => {
      if (state.selected !== object.id || state.touring || state.followZoom || state.targetL === initialTarget || state.L === previous.L) return
      if (marker && state.L >= marker.from && state.L <= marker.to) return
      const distance = Math.abs(state.L - scale)
      if (distance > 1.6 && distance > Math.abs(previous.L - scale)
        && Math.abs(state.targetL - scale) > 1.6) select(null)
    })
  }, [object, select])

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.querySelector('dialog[open]')) select(null)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [select])

  if (!object && entry?.card) {
    // Objects of the atlas (small bodies, nebulae, clusters, galaxies).
    const card = entry.card
    const lightYears = entry.distanceLy
    const travel = entry.lightTravelYears ?? (lightYears !== undefined && lightYears < 1e8 ? lightYears : undefined)
    const range = entry.distanceRangeLy
    const distance = range && range[0] !== range[1]
      ? `${formatLength(range[0] * LY)} to ${formatLength(range[1] * LY)}`
      : lightYears !== undefined ? `≈ ${formatLength(lightYears * LY)}` : undefined
    const travelTime = range && range[0] !== range[1]
      ? `${formatYears(range[0])} to ${formatYears(range[1])}`
      : travel !== undefined ? `≈ ${formatYears(travel)}` : undefined
    const size = entry.sizeMeters
    const related = relatedCosmicVisits[entry.id]?.map(id => atlasEntry(id))
    return <div className="info-slot">
      <aside className="info-card open" data-hud-block key={entry.id} aria-labelledby="info-title" tabIndex={0}>
        <div className="caption">{card.caption}</div>
        <h2 id="info-title" aria-live="polite">{entry.name}</h2>
        <div className="info-summary">
          <dl>
            {size !== undefined && <div><dt>{card.measure}</dt><dd>{formatLength(size)}</dd></div>}
            {distance
              ? <div><dt>{entry.redshift ? 'Comoving distance' : 'Distance'}</dt><dd>{distance}</dd></div>
              : size !== undefined && <div><dt>Order of magnitude</dt><dd>10<sup>{Math.log10(size).toLocaleString('en-US', { maximumFractionDigits: 1 })}</sup> m</dd></div>}
            {travelTime && <div><dt>Light travel time</dt><dd>{travelTime}</dd></div>}
            {entry.redshift && <div><dt>Redshift (z)</dt><dd>{entry.redshift.toLocaleString('en-US', { maximumFractionDigits: 4 })}</dd></div>}
          </dl>
          {photo && <PhotoFigure photo={photo} path={`${entry.family === 'nebula' ? 'nebuleuses' : 'observations'}/${photo.assetId ?? entry.id}`} />}
        </div>
        <p>{card.fact}</p>
        <div className="info-actions">
          {canFrame && <button type="button" className="mode" onClick={go}>Go to object</button>}
          {visiting && <button type="button" className="mode" onClick={leaveVisit}>← Back to exploration</button>}
          {related?.map(target => target && <button key={target.id} type="button" className="mode" onClick={() => visitTo(target.id)}>
            Visit {target.name}
          </button>)}
          {card.source && <a className="info-source" href={card.source.url}>{card.source.title}</a>}
        </div>
        <button type="button" className="mode icon-button close" aria-label="Close object profile" onClick={() => select(null)}>×</button>
      </aside>
    </div>
  }
  if (!object) return null
  return <div className="info-slot">
    <aside className="info-card open" data-hud-block key={object.id} aria-labelledby="info-title" tabIndex={0}>
      <div className="caption">{object.id === m87.id ? 'Supermassive black hole' : captions[object.layer]}</div>
      <h2 id="info-title" aria-live="polite">{object.name}</h2>
      {object.measure && <span className="info-badge">{object.measure.badge}</span>}
      <div className="info-summary">
        <dl>
          <div>
            <dt>{object.measure?.label ?? (object.id === m87.id || object.id === sagittarius.id ? 'Horizon diameter (non-rotating)' : measure[object.visual] ?? 'Diameter')}</dt>
            <dd>{object.measure?.prefix}{formatLength(object.sizeMeters)}</dd>
          </div>
          <div>
            <dt>Order of magnitude</dt>
            <dd>10<sup>{Math.log10(object.sizeMeters).toLocaleString('en-US', { maximumFractionDigits: 1 })}</sup> m</dd>
          </div>
        </dl>
        {photo && <PhotoFigure photo={photo} path={`observations/${photo.assetId ?? object.id}`} />}
        {diagram && <DiagramFigure id={object.id} diagram={diagram} />}
      </div>
      <p>{object.fact}</p>
      {(object.source || canFrame || visiting) && <div className="info-actions">
        {canFrame && <button type="button" className="mode" onClick={event => {
          go()
          event.currentTarget.closest('aside')?.focus()
        }}>Go to object</button>}
        {visiting && <button type="button" className="mode" onClick={leaveVisit}>← Back to exploration</button>}
        {object.source && <a className="info-source" href={object.source.url}>{object.source.title}</a>}
      </div>}
      <button type="button" className="mode icon-button close" aria-label="Close object profile" onClick={() => select(null)}>×</button>
    </aside>
  </div>
}
