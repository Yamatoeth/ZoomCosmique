import { useEffect, useMemo, useRef, type RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import { hudBlocks, rectanglesOverlap } from '../../core/hudBlocks'
import { shaderMaterial } from '@react-three/drei'
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, Color, Group, LineBasicMaterial, LineLoop, LineSegments, Points, Vector3,
} from 'three'
import { J2000, orbitalEpoch, orbitPath, orbitPosition, planetElements, smallBodyElements } from '../../core/kepler'
import { SOLAR_ORBITS_FROM, smoothstep } from '../../core/scaleMath'
import { AU, orbits } from '../../data/orbits'
import { familyColors, smallBodies, type SmallBodyOrbit } from '../../data/smallBodies'
import { smallBodyOrbits } from './smallBodyData'
import { useScaleStore } from '../../state/useScaleStore'
import { simulatedJd } from '../../state/useTimeStore'
import { outputColor } from '../terrainShaders'
import { spacePosition } from './layout'
import { objects, type SpaceKind } from '../../data/objects'

/** The orbital view begins once the Sun has shrunk well inside the view. */
export const orbitalFade = (L: number) => smoothstep((L - SOLAR_ORBITS_FROM) / .4)

/**
 * Each planet leaves the size comparison, next to the Sun, and glides to its real place
 * as the view widens: small planets first, the giants once their globe has shrunk to a
 * point. The flight depends on the scale only, so zooming back in reverses it.
 */
const departures = orbits.map(orbit => {
  const sun = spacePosition('soleil')
  const at = spacePosition(orbit.id as SpaceKind).clone().sub(sun).divideScalar(AU)
  const size = objects.find(o => o.id === orbit.id)!.sizeMeters
  return {
    angle: Math.atan2(at.z, at.x),
    radius: Math.hypot(at.x, at.z),
    height: at.y,
    // The point takes over from the globe as it fades out of the comparison.
    shown: Math.log10(size) + 2.5,
    // Leave once the comparison globe is a few pixels wide…
    from: Math.max(SOLAR_ORBITS_FROM, Math.log10(size) + 2.9),
    // …and land when the orbit fills about a quarter of the view.
    to: Math.log10(orbit.a * AU) + .55,
  }
})
/** Share of the flight to the real orbit covered at scale L (0: comparison place, 1: orbit). */
export const planetArrival = (i: number, L: number) => {
  const d = departures[i]!
  return smoothstep((L - d.from) / (d.to - d.from))
}
const wrapAngle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))

const BELT_COUNT = 5000
const SUN_INDEX = orbits.length

const Glow = shaderMaterial({ uDpr: 1, uFade: 0 }, /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>
  attribute vec3 aColor;
  attribute float aSize;
  attribute float aAlpha;
  varying vec3 vColor;
  varying float vAlpha;
  uniform float uDpr, uFade;
  void main() {
    vColor = aColor;
    vAlpha = aAlpha * uFade;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
    gl_PointSize = aSize * uDpr;
    #include <logdepthbuf_vertex>
  }
`, /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_fragment>
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    #include <logdepthbuf_fragment>
    vec2 p = gl_PointCoord * 2. - 1.;
    float r2 = dot(p, p);
    if (r2 > 1.) discard;
    float core = exp(-r2 * 10.);
    float halo = exp(-r2 * 2.8) * .42;
    gl_FragColor = vec4(vColor * (core * 1.7 + halo), (core + halo) * vAlpha);
    ${outputColor}
  }
`)

function glowPoints(count: number, fill: (i: number, color: Color) => [x: number, y: number, z: number, size: number, alpha: number]) {
  const position = new Float32Array(count * 3)
  const tint = new Float32Array(count * 3)
  const size = new Float32Array(count)
  const alpha = new Float32Array(count)
  const color = new Color()
  for (let i = 0; i < count; i++) {
    const [x, y, z, s, a] = fill(i, color)
    position.set([x, y, z], i * 3)
    color.toArray(tint, i * 3)
    size[i] = s
    alpha[i] = a
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(position, 3))
  geometry.setAttribute('aColor', new BufferAttribute(tint, 3))
  geometry.setAttribute('aSize', new BufferAttribute(size, 1))
  geometry.setAttribute('aAlpha', new BufferAttribute(alpha, 1))
  const material = new Glow({ transparent: true, depthTest: false, depthWrite: false, blending: AdditiveBlending })
  const points = new Points(geometry, material)
  points.frustumCulled = false
  points.renderOrder = 20
  return points
}

function build() {
  const group = new Group()
  group.name = 'Solar System'

  // Real elliptical orbits (JPL approximate elements) at the page's reference date.
  const lines = orbits.map(orbit => {
    const material = new LineBasicMaterial({
      color: orbit.color, transparent: true, opacity: 0, depthTest: false, depthWrite: false, blending: AdditiveBlending,
    })
    const loop = new LineLoop(new BufferGeometry().setFromPoints(orbitPath(planetElements(orbit.id, orbitalEpoch))), material)
    loop.renderOrder = 19
    loop.frustumCulled = false
    loop.name = `Orbit of ${orbit.name}`
    group.add(loop)
    return { loop, material, base: orbit.id === 'terre' ? .75 : .5 }
  })

  // Planets plus one extra point marking the Sun once its disc becomes sub-pixel.
  const bodies = glowPoints(orbits.length + 1, (i, color) => {
    if (i === SUN_INDEX) { color.set('#fff1c9'); return [0, 0, 0, 16, 0] }
    const orbit = orbits[i]!
    color.set(orbit.color)
    return [orbit.a, 0, 0, orbit.size, 1]
  })
  bodies.name = 'Planets'
  group.add(bodies)

  let seed = 0x2f6b1d3
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const belt = glowPoints(BELT_COUNT, (_, color) => {
    const a = 2.15 + 1.15 * random() ** 1.3
    const angle = random() * Math.PI * 2
    const height = (random() + random() + random() - 1.5) * .09 * a
    color.setHSL(.07 + .05 * random(), .22, .55 + .2 * random())
    return [a * Math.cos(angle), height, a * Math.sin(angle), 1.4 + 1.6 * random() ** 3, .35 + .4 * random()]
  })
  belt.name = 'Asteroid Belt'
  group.add(belt)

  return { group, lines, bodies, belt, small: null as SmallBodyLayer | null, pathJd: orbitalEpoch }
}

interface SmallBodyLayer {
  group: Group
  orbits: { loop: LineLoop; material: LineBasicMaterial }[]
  points: Points
  tails: LineSegments
}

/** Orbits, positions and comet tails of the small bodies, once their JPL elements are loaded. */
function buildSmallBodies(data: Record<string, SmallBodyOrbit>): SmallBodyLayer {
  const group = new Group()
  group.name = 'Small bodies'
  const color = new Color()
  const orbitLines = smallBodies.map(body => {
    const orbit = data[body.id]
    const material = new LineBasicMaterial({
      color: familyColors[body.family], transparent: true, opacity: 0, depthTest: false, depthWrite: false, blending: AdditiveBlending,
    })
    const points = orbit ? orbitPath(smallBodyElements(orbit, orbitalEpoch), body.family === 'comet' ? 720 : 360) : [new Vector3()]
    const loop = new LineLoop(new BufferGeometry().setFromPoints(points), material)
    loop.renderOrder = 18
    loop.frustumCulled = false
    loop.name = `Orbit of ${body.name}`
    group.add(loop)
    return { loop, material }
  })
  const points = glowPoints(smallBodies.length, (i, c) => {
    const body = smallBodies[i]!
    c.copy(color.set(familyColors[body.family]))
    return [0, 0, 0, body.family === 'dwarf' ? 7 : 5.5, 0]
  })
  points.name = 'Small body positions'
  group.add(points)
  // Two segments per comet: a bright ion tail and a fainter, wider dust tail.
  const tailGeometry = new BufferGeometry()
  tailGeometry.setAttribute('position', new BufferAttribute(new Float32Array(smallBodies.length * 12), 3))
  tailGeometry.setAttribute('color', new BufferAttribute(new Float32Array(smallBodies.length * 12), 3))
  const tails = new LineSegments(tailGeometry, new LineBasicMaterial({
    vertexColors: true, transparent: true, opacity: 0, depthTest: false, depthWrite: false, blending: AdditiveBlending,
  }))
  tails.frustumCulled = false
  tails.renderOrder = 19
  group.add(tails)
  return { group, orbits: orbitLines, points, tails }
}

const smallPosition = new Vector3()
const tailDirection = new Vector3()


interface Rect { left: number; top: number; right: number; bottom: number }

export function OrbitalLayer({ labels }: { labels: RefObject<HTMLDivElement> }) {
  const sky = useMemo(build, [])
  const tags = useRef<(HTMLElement | null)[]>([])
  const smallTags = useRef<(HTMLElement | null)[]>([])
  const point = useMemo(() => new Vector3(), [])
  const placed = useMemo<Rect[]>(() => [], [])
  const sun = useMemo(() => spacePosition('soleil'), [])
  // Earth first so it keeps its label when the inner system gets crowded.
  const order = useMemo(() => orbits.map((_, i) => i).sort((a, b) =>
    (orbits[a]!.id === 'terre' ? -1 : orbits[a]!.a) - (orbits[b]!.id === 'terre' ? -1 : orbits[b]!.a)), [])

  useEffect(() => {
    tags.current = orbits.map(o => labels.current?.querySelector<HTMLElement>(`[data-orbit="${o.id}"]`) ?? null)
    smallTags.current = smallBodies.map(b => labels.current?.querySelector<HTMLElement>(`[data-small="${b.id}"]`) ?? null)
  }, [labels])

  useEffect(() => () => {
    sky.lines.forEach(l => l.loop.geometry.dispose())
    if (sky.small) {
      sky.small.orbits.forEach(o => { o.loop.geometry.dispose(); o.material.dispose() })
      for (const p of [sky.small.points, sky.small.tails]) { p.geometry.dispose(); (p.material as LineBasicMaterial).dispose() }
    }
    sky.lines.forEach(l => l.material.dispose())
    for (const p of [sky.bodies, sky.belt]) { p.geometry.dispose(); (p.material as InstanceType<typeof Glow>).dispose() }
  }, [sky])

  // Planets keep their real places while a visit flies the camera to one of them.
  const anchored = useRef(0)

  useFrame(({ camera, size, gl, clock }, dt) => {
    const { L, focusWorld, hiddenFamilies, showPlanetOrbits, showSmallBodyOrbits, visit, visitWeight } = useScaleStore.getState()
    anchored.current += ((visit ? 1 : 0) - anchored.current) * -Math.expm1(-4 * dt)
    const fade = orbitalFade(L)
    // Stay active during the visit of a small body so that its label is placed.
    const visitingSmall = Boolean(visit && visitWeight > 0 && smallBodies.some(b => b.id === visit.id))
    sky.group.visible = fade > 0 || visitingSmall
    if (!sky.group.visible) {
      for (const tag of [...tags.current, ...smallTags.current]) if (tag) { tag.style.visibility = 'hidden'; tag.style.opacity = '0' }
      return
    }
    const unit = 10 ** L
    sky.group.position.set((sun.x - focusWorld[0]) / unit, (sun.y - focusWorld[1]) / unit, (sun.z - focusWorld[2]) / unit)
    sky.group.scale.setScalar(AU / unit)
    sky.group.updateMatrixWorld()

    const jd = simulatedJd()
    const years = (jd - J2000) / 365.25
    // Planetary elements drift slowly over centuries: redraw the ellipses after a decade of simulated time.
    if (Math.abs(jd - sky.pathJd) > 3652) {
      sky.pathJd = jd
      sky.lines.forEach((line, i) => {
        line.loop.geometry.dispose()
        line.loop.geometry = new BufferGeometry().setFromPoints(orbitPath(planetElements(orbits[i]!.id, jd)))
      })
    }
    const positions = sky.bodies.geometry.getAttribute('position') as BufferAttribute
    const alphas = sky.bodies.geometry.getAttribute('aAlpha') as BufferAttribute
    const dpr = gl.getPixelRatio()
    for (const p of [sky.bodies, sky.belt]) {
      const uniforms = (p.material as InstanceType<typeof Glow>).uniforms
      uniforms.uFade!.value = fade
      uniforms.uDpr!.value = dpr
    }
    sky.belt.rotation.y = -years / 4.6 * Math.PI * 2

    placed.length = 0
    placed.push(...hudBlocks(clock.elapsedTime))
    const minY = 8, maxY = size.height - 8
    for (const i of order) {
      const orbit = orbits[i]!
      const radius = orbit.a * AU / unit
      // Orbits shrinking below a few pixels collapse into the Sun's glare.
      const visible = smoothstep((radius - .012) / .03)
      const arrival = Math.max(planetArrival(i, L), anchored.current)
      const line = sky.lines[i]!
      line.loop.visible = showPlanetOrbits
      // The orbit is drawn as its planet reaches it.
      line.material.opacity = line.base * fade * visible * smoothstep((arrival - .5) / .45)
      const real = orbitPosition(planetElements(orbit.id, jd), smallPosition)
      // From the comparison place to the orbit: the angle turns, the distance grows in logs.
      const d = departures[i]!
      const ring = Math.hypot(real.x, real.z)
      const angle = d.angle + wrapAngle(Math.atan2(real.z, real.x) - d.angle) * arrival
      const reach = Math.exp(Math.log(d.radius) + (Math.log(ring) - Math.log(d.radius)) * arrival)
      const x = reach * Math.cos(angle), z = reach * Math.sin(angle)
      const y = d.height + (real.y - d.height) * arrival
      positions.setXYZ(i, x, y, z)
      const shownRadius = Math.hypot(x, y, z) * AU / unit
      alphas.setX(i, smoothstep((shownRadius - .012) / .03) * Math.max(smoothstep((L - d.shown) / .5), anchored.current))

      const tag = tags.current[i]
      if (!tag) continue
      // Label orbits that fit on screen; far larger ones only cross the horizon.
      let alpha = fade * smoothstep((shownRadius - .07) / .06) * (1 - smoothstep((radius - 2.5) / 1.5))
      if (alpha > 0) {
        point.set(x, y, z).applyMatrix4(sky.group.matrixWorld).project(camera)
        const left = (point.x * .5 + .5) * size.width + 9
        const top = (.5 - point.y * .5) * size.height - tag.offsetHeight - 4
        const rect = { left, top, right: left + tag.offsetWidth, bottom: top + tag.offsetHeight }
        if (point.z > 1 || rect.right > size.width - 8 || rect.left < 8 || rect.top < minY || rect.bottom > maxY
          || placed.some(r => rectanglesOverlap(r, rect))) alpha = 0
        else {
          placed.push(rect)
          tag.style.transform = `translate3d(${Math.round(left)}px,${Math.round(top)}px,0)`
        }
      }
      tag.style.opacity = String(alpha)
      tag.style.visibility = alpha > .01 ? 'visible' : 'hidden'
    }
    // Small-body positions at the same reference date as the planets.
    const data = smallBodyOrbits()
    if (data && !sky.small) {
      sky.small = buildSmallBodies(data)
      sky.group.add(sky.small.group)
      for (const material of [sky.small.points.material as InstanceType<typeof Glow>]) material.uniforms.uDpr!.value = dpr
    }
    if (sky.small) {
      const small = sky.small
      const smallPositions = small.points.geometry.getAttribute('position') as BufferAttribute
      const smallAlphas = small.points.geometry.getAttribute('aAlpha') as BufferAttribute
      const tailPositions = small.tails.geometry.getAttribute('position') as BufferAttribute
      const tailColors = small.tails.geometry.getAttribute('color') as BufferAttribute
      const pointUniforms = (small.points.material as InstanceType<typeof Glow>).uniforms
      pointUniforms.uFade!.value = 1
      pointUniforms.uDpr!.value = dpr
      ;(small.tails.material as LineBasicMaterial).opacity = fade
      for (const [i, body] of smallBodies.entries()) {
        const orbit = data?.[body.id]
        const hidden = hiddenFamilies.includes(body.family) || !orbit
        const visited = visit?.id === body.id ? visitWeight : 0
        const radius = (orbit?.a ?? 0) * AU / unit
        const shown = hidden ? 0 : fade * smoothstep((radius - .015) / .03) * (1 - smoothstep((radius - 60) / 40))
        const line = small.orbits[i]!
        line.loop.visible = showSmallBodyOrbits && !hidden
        line.material.opacity = .32 * shown
        const p = orbit ? orbitPosition(smallBodyElements(orbit, jd), smallPosition) : smallPosition.set(0, 0, 0)
        smallPositions.setXYZ(i, p.x, p.y, p.z)
        smallAlphas.setX(i, shown)
        // Comet tails point away from the Sun and grow near perihelion (lengths illustrative).
        const r = p.length()
        const length = body.family === 'comet' && !hidden ? Math.min(1.2, .22 / Math.max(r * r, .05)) : 0
        tailDirection.copy(p).normalize()
        const dust = tailDirection.clone().applyAxisAngle(new Vector3(0, 1, 0), .35).multiplyScalar(length * .8)
        tailPositions.setXYZ(i * 4, p.x, p.y, p.z)
        tailPositions.setXYZ(i * 4 + 1, p.x + tailDirection.x * length, p.y + tailDirection.y * length, p.z + tailDirection.z * length)
        tailPositions.setXYZ(i * 4 + 2, p.x, p.y, p.z)
        tailPositions.setXYZ(i * 4 + 3, p.x + dust.x, p.y + dust.y, p.z + dust.z)
        tailColors.setXYZ(i * 4, .7, .88, 1); tailColors.setXYZ(i * 4 + 1, 0, 0, 0)
        tailColors.setXYZ(i * 4 + 2, .55, .5, .4); tailColors.setXYZ(i * 4 + 3, 0, 0, 0)

        const tag = smallTags.current[i]
        if (!tag) continue
        let alpha = Math.max(hidden ? 0 : fade * smoothstep((radius - .12) / .08) * (1 - smoothstep((radius - 8) / 6)), visited)
        if (alpha > 0) {
          point.copy(p).applyMatrix4(sky.group.matrixWorld).project(camera)
          const left = (point.x * .5 + .5) * size.width + 8
          const top = (.5 - point.y * .5) * size.height - tag.offsetHeight - 3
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
      smallPositions.needsUpdate = smallAlphas.needsUpdate = tailPositions.needsUpdate = tailColors.needsUpdate = true
    }
    // The Sun's disc leaves the scale window near L = 12; a glare point takes over.
    // …and hands over to the star field of the solar neighbourhood.
    alphas.setX(SUN_INDEX, smoothstep((L - 11.4) / .6) * (1 - smoothstep((L - 15.6) / 1)))
    positions.needsUpdate = true
    alphas.needsUpdate = true
  }, -.4)

  return <primitive object={sky.group} />
}
