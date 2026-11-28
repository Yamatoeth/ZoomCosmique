import { useEffect } from 'react'
import { formatLength } from '../core/units'
import { LY } from '../data/cosmos'
import { objects } from '../data/objects'
import { m87, sagittarius } from '../data/blackHoles'
import { frameScale, useScaleStore } from '../state/useScaleStore'
import { atlasEntry } from '../data/atlas'
import { relatedCosmicVisits } from '../data/cosmicFeatures'
import { observationPhotos, photoRights, type CatalogPhoto } from '../data/observationPhotos'
import { microDiagrams, type MicroDiagram } from '../data/microDiagrams'
import { isVisitable } from '../core/visitTargets'

const captions = { ground: 'Repère terrestre', space: 'Corps céleste', micro: 'Monde microscopique', cosmic: 'Structure cosmique' }

const measure: Record<string, string> = {
  ant: 'Longueur', bacterium: 'Longueur', tardigrade: 'Longueur', hair: 'Épaisseur', sand: 'Taille', coin: 'Diamètre',
  human: 'Hauteur', giraffe: 'Hauteur', sequoia: 'Hauteur', eiffel: 'Hauteur', burj: 'Hauteur', everest: 'Altitude',
  whale: 'Longueur', trex: 'Longueur', diplodocus: 'Longueur', plane: 'Longueur', station: 'Envergure', hurricane: 'Diamètre',
  atom: 'Deux rayons de Bohr', xray: 'Longueur d’onde', gamma: 'Longueur d’onde',
  voyager: 'Distance de référence au Soleil', sedna: 'Distance à l’aphélie', 'proxima-distance': 'Distance',
  hand: 'Longueur', phone: 'Hauteur', stadium: 'Grand axe', city: 'Étendue',
}

function PhotoFigure({ path, photo }: { path: string; photo: CatalogPhoto }) {
  const rights = photoRights[photo.rights ?? 'ccBy']
  return <figure className="info-photo">
    <img src={`${import.meta.env.BASE_URL}photos/${path}.webp`} alt={photo.alt} decoding="async" />
    <figcaption>
      {photo.note && <strong className="info-photo-note">{photo.note}</strong>}
      <a href={photo.url} target="_blank" rel="noreferrer">{photo.credit}</a>
      {' · Image redimensionnée · '}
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
      <a href={url} target="_blank" rel="noreferrer">Agrandir le schéma</a>
      {diagram.reference && <> · <a href={diagram.reference} target="_blank" rel="noreferrer">Référence</a></>}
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
    const size = entry.sizeMeters
    const related = relatedCosmicVisits[entry.id]?.map(id => atlasEntry(id))
    return <div className="info-slot">
      <aside className="info-card open" data-hud-block key={entry.id} aria-labelledby="info-title" tabIndex={0}>
        <div className="caption">{card.caption}</div>
        <h2 id="info-title" aria-live="polite">{entry.name}</h2>
        <div className="info-summary">
          <dl>
            {size !== undefined && <div><dt>{card.measure}</dt><dd>{formatLength(size)}</dd></div>}
            {lightYears !== undefined
              ? <div><dt>Distance</dt><dd>{formatLength(lightYears * LY)}</dd></div>
              : size !== undefined && <div><dt>Ordre de grandeur</dt><dd>10<sup>{Math.log10(size).toLocaleString('fr-FR', { maximumFractionDigits: 1 })}</sup> m</dd></div>}
          </dl>
          {photo && <PhotoFigure photo={photo} path={`${entry.family === 'nebula' ? 'nebuleuses' : 'observations'}/${photo.assetId ?? entry.id}`} />}
        </div>
        <p>{card.fact}</p>
        <div className="info-actions">
          {canFrame && <button type="button" className="mode" onClick={go}>Y aller</button>}
          {visiting && <button type="button" className="mode" onClick={leaveVisit}>← Retour au parcours</button>}
          {related?.map(target => target && <button key={target.id} type="button" className="mode" onClick={() => visitTo(target.id)}>
            Visiter {target.name}
          </button>)}
          {card.source && <a className="info-source" href={card.source.url}>{card.source.title}</a>}
        </div>
        <button type="button" className="mode icon-button close" aria-label="Fermer la fiche" onClick={() => select(null)}>×</button>
      </aside>
    </div>
  }
  if (!object) return null
  return <div className="info-slot">
    <aside className="info-card open" data-hud-block key={object.id} aria-labelledby="info-title" tabIndex={0}>
      <div className="caption">{object.id === m87.id ? 'Trou noir supermassif' : captions[object.layer]}</div>
      <h2 id="info-title" aria-live="polite">{object.name}</h2>
      {object.measure && <span className="info-badge">{object.measure.badge}</span>}
      <div className="info-summary">
        <dl>
          <div>
            <dt>{object.measure?.label ?? (object.id === m87.id || object.id === sagittarius.id ? 'Diamètre de l’horizon (sans rotation)' : measure[object.visual] ?? 'Diamètre')}</dt>
            <dd>{object.measure?.prefix}{formatLength(object.sizeMeters)}</dd>
          </div>
          <div>
            <dt>Ordre de grandeur</dt>
            <dd>10<sup>{Math.log10(object.sizeMeters).toLocaleString('fr-FR', { maximumFractionDigits: 1 })}</sup> m</dd>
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
        }}>Y aller</button>}
        {visiting && <button type="button" className="mode" onClick={leaveVisit}>← Retour au parcours</button>}
        {object.source && <a className="info-source" href={object.source.url}>{object.source.title}</a>}
      </div>}
      <button type="button" className="mode icon-button close" aria-label="Fermer la fiche" onClick={() => select(null)}>×</button>
    </aside>
  </div>
}
