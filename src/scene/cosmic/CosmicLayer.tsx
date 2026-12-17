import { useEffect, useMemo, useRef, type RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import { hudBlocks, rectanglesOverlap } from '../../core/hudBlocks'
import { BufferGeometry, Color, Group, LineBasicMaterial, Line, Mesh, Vector3, type Material, type Points, type ShaderMaterial } from 'three'
import { COSMIC_CARD_FROM, smoothstep } from '../../core/scaleMath'
import {
  betelgeuse, clusters, discNormal, featuredGalaxies, GALACTIC_CENTER_DISTANCE, KLY, localGroup, LY, MLY, nearbyStars, skyPosition, UNIVERSE_RADIUS,
} from '../../data/cosmos'
import { useScaleStore, zoomCardFollowing } from '../../state/useScaleStore'
import { cosmicFeatures } from '../../data/cosmicFeatures'
import { objects } from '../../data/objects'
import { HELIOPAUSE, LOCAL_CLOUD_RADIUS } from '../../data/interstellar'
import { AU } from '../../data/orbits'
import { m87, sagittarius } from '../../data/blackHoles'
import { ephemeridesBlend, GALACTIC_CENTER, M87_POSITION, moveVoyager, PROBES, PROXIMA, setEphemerisAnchors, SUN, VOYAGER } from './anchors'
import { probes } from '../../data/probes'
import { probeOffset } from '../../core/solarPositions'
import { satelliteData } from '../space/smallBodyData'
import { simulatedJd } from '../../state/useTimeStore'
import { cosmicLabels } from './labels'
import { lazyCatalogue, loadCatalogue, loadStarPositions } from './catalogues'
import { cosmicWeb, discGlow, irregular, microwaveSphere, PointCloud, random, spheroid, spiralDisc, tiltTo, gaussian } from './builders'
import { heliosphere, loadEphemerides, localCloud, sednaOrbit, VOYAGER_ESCAPE_JD, voyagerMarker, voyagerOffset } from './interstellar'
import { cosmicFeatureModel } from './featureModels'
import { createBlackHole } from './blackHole'

/** Fade in over [a, b], out over [c, d]. */
const band = (L: number, a: number, b: number, c = Infinity, d = Infinity) =>
  smoothstep((L - a) / (b - a)) * (c === Infinity ? 1 : 1 - smoothstep((L - c) / (d - c)))

interface Layer {
  group: Group
  /** Anchor of the local frame, in metres. */
  anchor: Vector3
  /** Metres per local unit. */
  unit: number
  fade: (L: number) => number
  visitId?: string
  routeCard?: { id: string; scale: number }
  faceCamera?: boolean
  cosmologyIllustration?: boolean
  materials: (ShaderMaterial | LineBasicMaterial)[]
  catalogue?: {
    from: number
    until: number
    fallback: Points<BufferGeometry, ShaderMaterial>
    load: () => Float32Array | undefined
    build: (rows: Float32Array) => Points<BufferGeometry, ShaderMaterial>
    points?: Points<BufferGeometry, ShaderMaterial>
    since?: number
  }
}

function layer(name: string, anchor: Vector3, unit: number, fade: (L: number) => number,
  children: (Points | Mesh | Line)[], cardId?: string, cardScale?: number): Layer {
  const group = new Group()
  group.name = name
  if (children.length) group.add(...children)
  const object = cardId ? objects.find(o => o.id === cardId) : undefined
  const routeCard = object ? { id: object.id, scale: cardScale ?? Math.log10(object.sizeMeters) } : undefined
  return { group, anchor, unit, fade, routeCard, materials: children.map(c => c.material as ShaderMaterial | LineBasicMaterial) }
}

const loadNearby = lazyCatalogue(() => loadCatalogue('etoiles-voisines', 7))

function nearbyCatalogue(rows: Float32Array) {
  const cloud = new PointCloud(), color = new Color()
  for (let i = 0; i < rows.length; i += 7) {
    color.setRGB(rows[i + 3]!, rows[i + 4]!, rows[i + 5]!)
    const size = rows[i + 6]!
    cloud.add(rows[i]!, rows[i + 1]!, rows[i + 2]!, color, size, .28 + .72 * smoothstep(size / 7))
  }
  return cloud.build('HYG · Stars within 80 ly')
}

const loadGalaxies = lazyCatalogue(() => loadCatalogue('galaxies-2mrs', 4))

function galaxyCatalogue(rows: Float32Array) {
  const cloud = new PointCloud(), color = new Color()
  const faint = new Color('#aabfff'), bright = new Color('#ffedcd')
  for (let i = 0; i < rows.length; i += 4) {
    const light = smoothstep((12 - rows[i + 3]!) / 4.5)
    color.copy(faint).lerp(bright, light)
    cloud.add(rows[i]!, rows[i + 1]!, rows[i + 2]!, color, 1.05 + 2.2 * light, .29 + .52 * light)
  }
  return cloud.build('2MRS · Observed galaxies')
}

function build() {
  // Oort cloud: a shell of icy bodies from about 2 000 to 100 000 AU (local unit: light-year).
  const oort = new PointCloud(), rOort = random(11)
  for (let i = 0; i < 9000; i++) {
    const r = .03 + 1.55 * Math.sqrt(rOort())
    const d = new Vector3(gaussian(rOort), gaussian(rOort), gaussian(rOort)).normalize().multiplyScalar(r)
    oort.add(d.x, d.y, d.z, '#bcd3ff', 1 + rOort(), .18 + .25 * rOort())
  }

  // The Sun and its real neighbours (light-years).
  const stars = new PointCloud(), sun = new PointCloud(), v = new Vector3()
  sun.add(0, 0, 0, '#fff1c9', 10, 1)
  for (const s of nearbyStars) {
    skyPosition(s, v).divideScalar(LY)
    stars.add(v.x, v.y, v.z, s.color, s.size, .95)
  }
  const fallbackStars = stars.build('Nearby stars · Fallback')
  const neighbourhood = layer('Nearby stars', SUN, LY, L => band(L, 15.2, 16, 18.8, 19.6),
    [fallbackStars, sun.build('Sun')], 'voisinage')
  neighbourhood.catalogue = { from: 14.8, until: 19.6, fallback: fallbackStars, load: loadNearby, build: nearbyCatalogue }
  const starVisits = nearbyStars.map(star => {
    const point = new PointCloud()
    point.add(0, 0, 0, star.color, Math.max(16, 2 * star.size), 1)
    return { ...layer(star.name, skyPosition(star).add(SUN), LY, () => 0, [point.build(star.name)]), visitId: star.id }
  })

  // The Sun and Betelgeuse with the 550 light-years between them (light-years).
  const pair = new PointCloud(), far = skyPosition(betelgeuse).divideScalar(LY)
  pair.add(0, 0, 0, '#fff1c9', 9, 1)
  pair.add(far.x, far.y, far.z, betelgeuse.color, betelgeuse.size, 1)

  const closest = PROXIMA.clone().sub(SUN).divideScalar(LY)
  const proximaEndpoint = new PointCloud()
  proximaEndpoint.add(closest.x, closest.y, closest.z, '#ff995f', 6.2, .88)
  // Before its Saturn flyby, Voyager 1 was not yet on the straight path extrapolated here.
  const voyager = layer('Voyager 1', VOYAGER, AU, L => (simulatedJd() >= VOYAGER_ESCAPE_JD ? 1 : 0)
    * ephemeridesBlend() * band(L, 12.93, 13.3, 14.25, 14.65), [])
  // Other outbound spacecraft, hidden before their last planetary flyby or while their states load.
  const probeLayers = probes.map(probe => {
    const marker = new PointCloud()
    marker.add(0, 0, 0, probe.color, 9, .95)
    return { ...layer(probe.name, PROBES[probe.id]!, AU, L => (satelliteData() && simulatedJd() >= probe.escapeJd ? 1 : 0)
      * band(L, 12.8, 13.15, 14.15, 14.55), [marker.build(probe.name)]), visitId: probe.id }
  })
  const sedna = layer('Sedna orbit', SUN, AU, L => ephemeridesBlend() * band(L, 13.43, 13.9, 14.61, 15.12), [])

  // The Milky Way around its centre (kly). The Sun sits 26 kly towards −X,
  // just outside the Orion spur.
  const milky = new PointCloud()
  spiralDisc(milky, {
    radius: 52, count: 72000, arms: 4, pitch: 12.5, armPhase: Math.PI + .62, armRadius: GALACTIC_CENTER_DISTANCE / 1000,
    bulge: .15, bar: { angle: Math.PI - 27 * Math.PI / 180, length: 14 }, spur: { phase: Math.PI, radius: GALACTIC_CENTER_DISTANCE / 1000 },
    core: '#ffd8a3', arm: '#c9d6ff', young: '#9fc0ff', seed: 7,
  }, p => p)
  const milkyGlow = discGlow(110, new Vector3(0, 1, 0), '#ffd3a0', '#9db6ff')
  const blackHoleMarker = (name: string, position: Vector3, from: number, to: number) => {
    const marker = new PointCloud()
    marker.add(0, 0, 0, '#ffbc91', 10, .95)
    const ramp = Math.min(.5, (to - from) / 3)
    return layer(name, position, LY, L => band(L, from, from + ramp, to - ramp, to), [marker.build(name)])
  }

  // The Local Group, at real directions and distances (kly).
  const group = new PointCloud()
  let andromedaGlow: Mesh | null = null
  for (const [i, g] of localGroup.entries()) {
    const center = skyPosition(g).divideScalar(KLY)
    const normal = g.inclination !== undefined ? discNormal(g) : new Vector3(0, 1, 0)
    const tilt = tiltTo(normal)
    const place = (p: Vector3) => p.applyQuaternion(tilt).add(center)
    const r = g.diameter / 2000
    if (g.kind === 'spiral') {
      spiralDisc(group, {
        radius: r, count: g.id === 'andromede' ? 11000 : 3800, arms: 2, pitch: g.id === 'andromede' ? 8 : 18,
        armPhase: i, armRadius: r * .5, bulge: g.id === 'andromede' ? .2 : .08,
        core: '#ffe2b8', arm: '#d5dcff', young: '#a9c4ff', seed: 100 + i, sizeScale: .9,
      }, place)
      if (g.id === 'andromede') {
        andromedaGlow = discGlow(g.diameter / 1000 * 1.1, normal, '#ffdcb0', '#a8bcff')
        andromedaGlow.position.copy(center)
      }
    } else if (g.kind === 'irregular') irregular(group, Math.round(400 + g.diameter / 12), r, g.color, 200 + i, place)
    else spheroid(group, g.kind === 'elliptical' ? 600 : 220, r, g.color, 300 + i, place)
  }

  const galaxyMarkers = new PointCloud()
  const galaxyLayers = featuredGalaxies.map((g, i) => {
    const anchor = skyPosition(g).add(SUN)
    const offset = anchor.clone().sub(SUN).divideScalar(KLY)
    galaxyMarkers.add(offset.x, offset.y, offset.z, g.color, 6, .9)

    const points = new PointCloud()
    const radius = g.diameter / 2000
    if (g.kind === 'spiral') {
      const tilt = tiltTo(discNormal(g))
      const barred = g.id === 'm83' || g.id === 'ngc1365' || g.id === 'ngc1300'
      spiralDisc(points, {
        radius, count: 4200, arms: g.id === 'm101' ? 4 : 2, pitch: 17,
        armPhase: i, armRadius: radius * .45, bulge: g.id === 'sombrero' ? .32 : .12,
        bar: barred ? { angle: i, length: radius * .42 } : undefined,
        core: '#ffe2b8', arm: '#d5dcff', young: '#a9c4ff', seed: 600 + i,
      }, p => p.applyQuaternion(tilt))
    } else {
      spheroid(points, 3000, radius, g.color, 600 + i, p => p)
    }
    const scale = Math.log10(g.diameter * LY)
    return { ...layer(g.name, anchor, KLY, L => band(L, scale - .6, scale - .2, scale + .65, scale + 1.35),
      [points.build(g.name)]), visitId: g.id }
  })

  const featureMarkers = new PointCloud()
  const featureLayers = cosmicFeatures.map((feature, i) => {
    const offset = skyPosition(feature.location)
    const anchor = offset.clone().add(SUN)
    if (feature.id !== 'vierge' && (feature.model === 'cluster' || feature.model === 'lens' || feature.model === 'quasar')) {
      offset.divideScalar(MLY)
      featureMarkers.add(offset.x, offset.y, offset.z, '#b6cdff', 7, .85)
    }
    // The detailed models are revealed by a visit. The sky map uses separate markers.
    return { ...layer(feature.name, anchor, feature.sizeMeters, () => 0, cosmicFeatureModel(feature, 1700 + i)),
      visitId: feature.id, faceCamera: feature.model === 'lens' || feature.id === 'pandore' }
  })

  // Nearby groups and great clusters at their real places, joined by a local web (Mly).
  const local = new PointCloud(), rLocal = random(17)
  const clusterNodes = clusters.map(c => skyPosition(c).divideScalar(MLY))
  for (const [i, c] of clusters.entries()) {
    const n = clusterNodes[i]!, spread = c.spread / 1e6
    for (let k = 0; k < c.members; k++) {
      local.add(n.x + gaussian(rLocal) * spread, n.y + gaussian(rLocal) * spread, n.z + gaussian(rLocal) * spread,
        rLocal() < .5 ? '#ffe9c8' : '#d6e0ff', 1.2 + 1.3 * rLocal() ** 2, .4 + .4 * rLocal())
    }
  }
  cosmicWeb(local, { radius: 1100, nodes: 190, points: 26000, jitter: 4.5, seed: 23, anchors: clusterNodes, size: 1.05 })
  const fallbackGalaxies = local.build('Local universe · Fallback')
  const localUniverse = layer('Local universe', SUN, MLY, L => band(L, 23.2, 24.2, 25.2, 25.9),
    [fallbackGalaxies], 'laniakea')
  localUniverse.catalogue = { from: 22, until: 25.9, fallback: fallbackGalaxies, load: loadGalaxies, build: galaxyCatalogue }

  // The whole observable universe: a web of filaments up to 46.5 billion light-years (Mly).
  const global = new PointCloud()
  cosmicWeb(global, { radius: UNIVERSE_RADIUS / 1e6, nodes: 620, points: 52000, jitter: 260, seed: 31,
    size: .95, alpha: .9, innerRadius: 1600 })

  const layers = [
    layer('Heliosphere', SUN, HELIOPAUSE, L => band(L, COSMIC_CARD_FROM, 13.32, 13.84, 14.36), [heliosphere()], 'heliosphere'),
    voyager,
    ...probeLayers,
    sedna,
    layer('Oort Cloud', SUN, LY, L => band(L, 14.6, 15.4, 17.2, 18), [oort.build('Oort Cloud')], 'oort'),
    layer('Distance from the Sun to Proxima Centauri', SUN, LY, L => band(L, 16.15, 16.53, 16.95, 17.31), [proximaEndpoint.build('Proxima Centauri')]),
    layer('Local Interstellar Cloud', SUN, LOCAL_CLOUD_RADIUS, L => band(L, 16.9, 17.36, 17.8, 18.36), [localCloud()], 'nuage-local'),
    neighbourhood,
    ...starVisits,
    layer('Sun and Betelgeuse', SUN, LY, L => band(L, 17.4, 18.1, 20.3, 21),
      [pair.build('Sun and Betelgeuse')], 'betelgeuse', 18.8),
    layer('Milky Way', GALACTIC_CENTER, KLY, L => band(L, 18.3, 19.3, 24.4, 25.3),
      [milky.build('Milky Way'), milkyGlow], 'voielactee'),
    blackHoleMarker('Sagittarius A* · Galactic Center', GALACTIC_CENTER, sagittarius.marker.from, sagittarius.marker.to),
    // The black hole itself, at its real size: far too small for the galaxy map, it is revealed by a visit.
    { ...layer('Sagittarius A*', GALACTIC_CENTER, sagittarius.sizeMeters, () => 0, createBlackHole()), visitId: sagittarius.id },
    layer('Local Group', SUN, KLY, L => band(L, 21.4, 22.4, 25, 26),
      [group.build('Local Group'), ...(andromedaGlow ? [andromedaGlow] : [])], 'groupelocal'),
    layer('Nearby galaxy markers', SUN, KLY, L => band(L, 23, 23.5, 25.05, 25.45), [galaxyMarkers.build('Nearby galaxy markers')]),
    ...galaxyLayers,
    layer('Distant object markers', SUN, MLY, L => band(L, 25, 25.35, 26.2, 26.65), [featureMarkers.build('Distant object markers')]),
    ...featureLayers,
    localUniverse,
    blackHoleMarker('M87* · Virgo Cluster', M87_POSITION, m87.marker.from, m87.marker.to),
    { ...layer('Cosmic web', SUN, MLY, L => band(L, 25, 25.8), [global.build('Cosmic web')], 'univers'),
      cosmologyIllustration: true },
    { ...layer('Cosmic microwave background', SUN, UNIVERSE_RADIUS * LY, L => band(L, 25.9, 26.7), [microwaveSphere()], 'univers'),
      cosmologyIllustration: true },
  ]
  return { layers, voyager, sedna }
}

interface Rect { left: number; top: number; right: number; bottom: number }

const voyagerPoint = new Vector3()

export function CosmicLayer({ labels }: { labels: RefObject<HTMLDivElement> }) {
  const { layers, voyager, sedna } = useMemo(build, [])
  const tags = useRef<(HTMLElement | null)[]>([])
  const point = useMemo(() => new Vector3(), [])
  const placed = useMemo<Rect[]>(() => [], [])

  useEffect(() => {
    tags.current = cosmicLabels.map(l => labels.current?.querySelector<HTMLElement>(`[data-cosmic="${l.id}"]`) ?? null)
  }, [labels])

  useEffect(() => () => {
    for (const l of layers) l.group.traverse(o => {
      const drawable = o as Mesh | Points | Line
      if ('geometry' in drawable && drawable.geometry) {
        drawable.geometry.dispose();
        (drawable.material as Material).dispose()
      }
    })
  }, [layers])

  useFrame(({ camera, size, gl, clock }) => {
    const state = useScaleStore.getState()
    const { L, focusWorld, visit, visitWeight, hiddenFamilies, showSmallBodyOrbits } = state
    const unit = 10 ** L, dpr = gl.getPixelRatio()
    if (L > 12.15 && L < 15.12 && voyager.materials.length === 0) {
      const data = loadEphemerides()
      if (data) {
        const marker = voyagerMarker(data.voyager, simulatedJd()), path = sednaOrbit(data.sedna)
        setEphemerisAnchors(marker.offset, path.center, path.aphelion)
        voyager.group.add(marker.points)
        voyager.materials.push(marker.points.material)
        sedna.group.add(path.orbit)
        sedna.materials.push(path.orbit.material)
      }
    }
    const satellites = satelliteData()
    if (satellites) for (const probe of probes) {
      const state = satellites.probes[probe.id]
      if (state) PROBES[probe.id]!.copy(SUN).add(probeOffset(state, simulatedJd(), voyagerPoint))
    }
    if (voyager.materials.length > 0) {
      const data = loadEphemerides()
      if (data) moveVoyager(voyagerOffset(data.voyager, simulatedJd(), voyagerPoint))
    }
    const starPositions = (L >= 14.8 && L < 19.6) || visit ? loadStarPositions() : undefined
    // Visiting a galaxy of the Local Group keeps its layer lit at the galaxy's own scale.
    const visitingGroup = visit && localGroup.some(g => g.id === visit.id) ? visitWeight : 0
    const followCard = L >= COSMIC_CARD_FROM && zoomCardFollowing(state)
    let nextCard: string | undefined
    let bestCardScore = 0
    let previousCardScore = 0
    for (const l of layers) {
      const visitFade = l.visitId ? (visit?.id === l.visitId ? visitWeight : 0)
        : l.group.name === 'Local Group' ? visitingGroup : 0
      const fade = Math.max(l.fade(L), visitFade)
      if (followCard && l.routeCard && fade > .2) {
        const score = fade / (1 + Math.abs(L - l.routeCard.scale))
        if (score > bestCardScore) {
          bestCardScore = score
          nextCard = l.routeCard.id
        }
        if (l.routeCard.id === state.selected) previousCardScore = Math.max(previousCardScore, score)
      }
      const cat = l.catalogue
      if (cat && !cat.points && L > cat.from && L < cat.until) {
        const rows = cat.load()
        if (rows) {
          cat.points = cat.build(rows)
          cat.since = clock.elapsedTime
          l.group.add(cat.points)
        }
      }
      l.group.visible = fade > .001 && (l !== sedna || showSmallBodyOrbits)
        && (!l.cosmologyIllustration || !hiddenFamilies.includes('illustrated-web'))
      if (!l.group.visible) continue
      const anchor = (l.visitId ? starPositions?.get(l.visitId) : undefined) ?? l.anchor
      l.group.position.set((anchor.x - focusWorld[0]) / unit, (anchor.y - focusWorld[1]) / unit, (anchor.z - focusWorld[2]) / unit)
      l.group.scale.setScalar(l.unit / unit)
      if (l.faceCamera) l.group.quaternion.copy(camera.quaternion)
      for (const m of l.materials) {
        if (m instanceof LineBasicMaterial) { m.opacity = .85 * fade; continue }
        m.uniforms.uFade!.value = fade
        if (m.uniforms.uTime) m.uniforms.uTime.value = clock.elapsedTime
        if (m.uniforms.uDpr) m.uniforms.uDpr.value = dpr
      }
      if (cat?.points && cat.since !== undefined) {
        const fraction = smoothstep((clock.elapsedTime - cat.since) / .75)
        cat.fallback.visible = fraction < 1
        cat.fallback.material.uniforms.uFade!.value = fade * (1 - fraction)
        cat.points.material.uniforms.uFade!.value = fade * fraction
        cat.points.material.uniforms.uDpr!.value = dpr
      }
    }
    if (nextCard && bestCardScore > previousCardScore + .035) state.selectZoomCard(nextCard)

    placed.length = 0
    placed.push(...hudBlocks(clock.elapsedTime))
    const minY = 8, maxY = size.height - 8
    for (const [i, label] of cosmicLabels.entries()) {
      const tag = tags.current[i]
      if (!tag) continue
      const ramp = Math.min(.5, (label.to - label.from) / 3)
      // The galactic-centre label marks the map; at the black hole's own scale it would sit on the horizon.
      const visited = label.card && visit?.id === label.card && label.id !== 'centre' ? visitWeight : 0
      const filtered = label.family !== undefined && hiddenFamilies.includes(label.family)
      let alpha = filtered ? 0 : Math.max(visited,
        band(L, label.from, label.from + ramp, label.to - ramp, label.to) * (label.ephemeris ? ephemeridesBlend() : 1)
        * (label.escapeJd !== undefined && (simulatedJd() < label.escapeJd || (label.id !== 'voyager-1' && !satelliteData())) ? 0 : 1))
      if (alpha > 0) {
        const position = starPositions?.get(label.id) ?? label.position
        point.set((position.x - focusWorld[0]) / unit, (position.y - focusWorld[1]) / unit, (position.z - focusWorld[2]) / unit)
          .project(camera)
        const left = (point.x * .5 + .5) * size.width + 8
        const above = (.5 - point.y * .5) * size.height - tag.offsetHeight - 3
        const top = label.id === 'sedna' ? Math.min(above, maxY - tag.offsetHeight) : above
        const rect = { left, top, right: left + tag.offsetWidth, bottom: top + tag.offsetHeight }
        if (point.z > 1 || rect.right > size.width - 8 || rect.left < 8 || rect.top < minY || rect.bottom > maxY
          || (!visited && placed.some(r => rectanglesOverlap(r, rect)))) alpha = 0
        else {
          placed.push(rect)
          tag.style.transform = `translate3d(${Math.round(left)}px,${Math.round(top)}px,0)`
        }
      }
      tag.style.opacity = String(alpha)
      tag.style.visibility = alpha > .01 ? 'visible' : 'hidden'
    }
  }, -.35)

  return <>{layers.map(l => <primitive key={l.group.name} object={l.group} />)}</>
}
