import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { formatLength, formatYears } from '../core/units'
import { LY } from '../data/cosmos'
import { objects } from '../data/objects'
import { m87, sagittarius } from '../data/blackHoles'
import { frameScale, useScaleStore } from '../state/useScaleStore'
import { atlasEntry, objectPageSlug } from '../data/atlas'
import { relatedCosmicVisits } from '../data/cosmicFeatures'
import { observationPhotos, photoRights, type CatalogPhoto } from '../data/observationPhotos'
import { microDiagrams, type MicroDiagram } from '../data/microDiagrams'
import { isVisitable } from '../core/visitTargets'
import { Compare } from './Compare'
import { comparisonMeasurement, profileMeasure } from '../data/measurements'
import type { Exoplanet } from '../data/surveyObjects'

const captions = { ground: 'Terrestrial landmark', space: 'Celestial body', micro: 'Microscopic world', cosmic: 'Cosmic structure' }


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

function ObjectPanel({ name, caption, badge, measurements, actions, children, close }: {
  name: string
  caption: string
  badge?: string
  measurements: ReactNode
  actions: ReactNode
  children: ReactNode
  close: () => void
}) {
  const [expanded, setExpanded] = useState(false)
  const start = useRef<{ id: number; y: number } | null>(null)
  const begin = (event: PointerEvent<HTMLElement>) => {
    if (!window.matchMedia('(max-width: 650px)').matches || event.pointerType !== 'touch' || !event.isPrimary) return
    start.current = { id: event.pointerId, y: event.clientY }
    event.currentTarget.setPointerCapture(event.pointerId)
  }
  const end = (event: PointerEvent<HTMLElement>) => {
    if (start.current?.id !== event.pointerId) return
    const delta = event.clientY - start.current.y
    start.current = null
    if (Math.abs(delta) > 24) setExpanded(delta < 0)
  }

  return <div className="info-slot">
    <aside className={expanded ? 'info-card open expanded' : 'info-card open'} data-hud-block aria-labelledby="info-title" tabIndex={0}>
      <header className="info-heading" onPointerDown={begin} onPointerUp={end} onPointerCancel={() => { start.current = null }}>
        <div className="caption">{caption}</div>
        <h2 id="info-title" aria-live="polite">{name}</h2>
      </header>
      {badge && <span className="info-badge">{badge}</span>}
      <dl>{measurements}</dl>
      <div className="info-actions info-primary">
        {actions}
        <button type="button" className="mode info-expand" aria-expanded={expanded} aria-controls="object-details"
          onClick={() => setExpanded(!expanded)}>{expanded ? 'Hide details' : 'Details'}</button>
      </div>
      <div className="info-details" id="object-details">{children}</div>
      <button type="button" className="mode icon-button close" aria-label="Close object profile" onClick={close}>×</button>
    </aside>
  </div>
}

const planetNumber = new Intl.NumberFormat('en-US', { maximumSignificantDigits: 3 })
const orbitalPeriod = (days: number) => days >= 730 ? `${planetNumber.format(days / 365.25)} yr` : `${planetNumber.format(days)} d`

/** Planets of an exoplanet system. Earth = 1 for radius and mass. */
function PlanetTable({ planets }: { planets: readonly Exoplanet[] }) {
  return <div className="planet-table">
    <table>
      <caption className="caption">Confirmed planets · Earth = 1</caption>
      <thead><tr><th scope="col">Planet</th><th scope="col">Radius</th><th scope="col">Mass</th><th scope="col">Orbit</th><th scope="col">Found</th></tr></thead>
      <tbody>{planets.map(planet => <tr key={planet.name}>
        <th scope="row">{planet.name}</th>
        <td>{planet.radius === null ? '—' : planetNumber.format(planet.radius)}</td>
        <td>{planet.mass === null ? '—' : planetNumber.format(planet.mass)}</td>
        <td>{planet.period === null ? '—' : orbitalPeriod(planet.period)}</td>
        <td title={planet.method}>{planet.year ?? '—'}</td>
      </tr>)}</tbody>
    </table>
  </div>
}

/** Copy a link that reopens this object, and point to its static page when it has one. */
function ShareLinks({ id }: { id: string }) {
  const [copied, setCopied] = useState(false)
  useEffect(() => setCopied(false), [id])
  const base = `${window.location.origin}${import.meta.env.BASE_URL}`
  const copy = () => {
    void navigator.clipboard?.writeText(`${base}?object=${encodeURIComponent(id)}`).then(() => setCopied(true), () => setCopied(false))
  }
  return <div className="info-share">
    <button type="button" className="mode" onClick={copy}>{copied ? 'Link copied' : 'Copy link'}</button>
    <span className="sr-only" role="status">{copied ? 'Link copied to the clipboard' : ''}</span>
    {objectPageSlug(id) && <a className="info-source" href={`${import.meta.env.BASE_URL}objects/${objectPageSlug(id)}/`}>Read the full page</a>}
  </div>
}

export function InfoCard() {
  const selected = useScaleStore(s => s.selected)
  const select = useScaleStore(s => s.select)
  const object = objects.find(o => o.id === selected)
  const entry = atlasEntry(selected)
  const comparable = entry && comparisonMeasurement(entry)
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
  const close = () => select(null)
  const actions = <>
    {canFrame && <button type="button" className="mode" onClick={event => {
      go()
      event.currentTarget.closest('aside')?.focus()
    }}>Go to object</button>}
    {visiting && <button type="button" className="mode" onClick={leaveVisit}>← Back to exploration</button>}
    {comparable && <Compare first={comparable} />}
  </>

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
    // The address bar always reopens the card on screen.
    const url = new URL(window.location.href)
    if (selected) url.searchParams.set('object', selected)
    else url.searchParams.delete('object')
    if (url.href !== window.location.href) window.history.replaceState(window.history.state, '', url)
  }, [selected])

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
    const related = (entry.related?.length ? entry.related : relatedCosmicVisits[entry.id])?.map(id => atlasEntry(id))
    const distanceMeasure = distance && <div><dt>{entry.redshift ? 'Comoving distance' : 'Distance'}</dt><dd>{distance}</dd></div>
    return <ObjectPanel name={entry.name} caption={card.caption} actions={actions} close={close} measurements={<>
      {size !== undefined ? <div><dt>{card.measure}</dt><dd>{formatLength(size)}</dd></div> : distanceMeasure}
      {travelTime && <div><dt>Light travel time</dt><dd>{travelTime}</dd></div>}
    </>}>
      {(size !== undefined || entry.redshift) && <dl className="info-more-measures">
        {size !== undefined && (distanceMeasure || <div><dt>Order of magnitude</dt><dd>10<sup>{Math.log10(size).toLocaleString('en-US', { maximumFractionDigits: 1 })}</sup> m</dd></div>)}
        {entry.redshift && <div><dt>Redshift (z)</dt><dd>{entry.redshift.toLocaleString('en-US', { maximumFractionDigits: 4 })}</dd></div>}
      </dl>}
      <p>{card.fact}</p>
      {card.planets && <PlanetTable planets={card.planets} />}
      {photo && <PhotoFigure photo={photo} path={`${entry.family === 'nebula' ? 'nebuleuses' : 'observations'}/${photo.assetId ?? entry.id}`} />}
      <div className="info-actions">
        {related?.map(target => target && <button key={target.id} type="button" className="mode" onClick={() => visitTo(target.id)}>
          Visit {target.name}
        </button>)}
        {card.source && <a className="info-source" href={card.source.url}>{card.source.title}</a>}
      </div>
      <ShareLinks id={entry.id} />
    </ObjectPanel>
  }
  if (!object) return null
  return <ObjectPanel name={object.name} caption={object.id === m87.id ? 'Supermassive black hole' : captions[object.layer]}
    badge={object.measure?.badge} actions={actions} close={close} measurements={<>
      <div>
        <dt>{profileMeasure(object)}</dt>
        <dd>{object.measure?.prefix}{formatLength(object.sizeMeters)}</dd>
      </div>
      <div className="info-secondary">
        <dt>Order of magnitude</dt>
        <dd>10<sup>{Math.log10(object.sizeMeters).toLocaleString('en-US', { maximumFractionDigits: 1 })}</sup> m</dd>
      </div>
    </>}>
    <p>{object.fact}</p>
    {photo && <PhotoFigure photo={photo} path={`observations/${photo.assetId ?? object.id}`} />}
    {diagram && <DiagramFigure id={object.id} diagram={diagram} />}
    {entry?.related?.length ? <div className="info-actions">
      {entry.related.map(id => atlasEntry(id)).map(target => target && <button key={target.id} type="button" className="mode" onClick={() => visitTo(target.id)}>
        Visit {target.name}
      </button>)}
    </div> : null}
    {object.source && <a className="info-source" href={object.source.url}>{object.source.title}</a>}
    <ShareLinks id={object.id} />
  </ObjectPanel>
}
