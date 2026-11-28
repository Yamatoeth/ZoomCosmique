import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { shaderMaterial } from '@react-three/drei'
import {
  AdditiveBlending, BackSide, BufferAttribute, Color, Group, InstancedBufferAttribute,
  InstancedBufferGeometry, Mesh, Points, SphereGeometry, Vector3,
} from 'three'
import { skyToSpace } from '../../core/focus'
import { smoothstep } from '../../core/scaleMath'
import { useScaleStore } from '../../state/useScaleStore'
import { noise, outputColor, worldVertex } from '../terrainShaders'
import { lazyCatalogue, loadCatalogue } from '../cosmic/catalogues'
import { sagittarius } from '../../data/blackHoles'
import { blackHoleFade } from './blackHole'
import { spacePosition } from './layout'

const count = 20_000
const galacticNormal = [0.400, 0.892, 0.210] as const
const loadSky = lazyCatalogue(() => loadCatalogue('ciel-hyg', 7))

const Galaxy = shaderMaterial({ uFade: 0 }, worldVertex, /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_fragment>
  varying vec3 vLocal;
  uniform float uFade;
  ${noise}
  void main() {
    #include <logdepthbuf_fragment>
    vec3 d=normalize(vLocal);
    float latitude=d.y;
    if(abs(latitude)>.57) discard;
    // Three-dimensional direction projected into a continuous noise domain
    // keeps the dusty band continuous across the spherical UV seam.
    vec2 p=vec2(d.x+.64*d.z,d.y-.68*d.z);
    float cloud=fbm(p*5.7+vec2(16.,7.));
    float fine=fbm(p*19.+cloud*2.);
    float spine=latitude+.095*(cloud-.5);
    float shoulder=exp(-spine*spine*22.);
    float band=exp(-spine*spine*125.);
    float rift=exp(-pow((spine+.032+.057*(fine-.5))*28.,2.));
    float core=.30+.70*pow(max(0.,d.x),4.);
    float emission=shoulder*.022 + band*core*(.27+.73*cloud)*(.49+.88*fine)*(1.-.80*rift);
    vec3 color=mix(vec3(.10,.15,.29),vec3(.39,.28,.23),cloud*core);
    gl_FragColor=vec4(color,emission*uFade*.51);
    ${outputColor}
  }
`)

const StarPoints = shaderMaterial({ uFade: 0, uDpr: 1, uLens: new Vector3() }, /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>
  attribute vec3 aDirection;
  attribute vec3 aTint;
  attribute float aSize;
  varying vec3 vTint;
  varying float vBrightness;
  uniform float uDpr;
  uniform vec3 uLens;
  void main() {
    vTint=aTint;
    vBrightness=.43+.45*aSize;
    vec4 view = modelViewMatrix * vec4(position + aDirection*850., 1.);
    if (uLens.z > 0. && view.z < 0.) {
      // Positive image of a point lens in angular coordinates on the sky.
      vec2 delta = view.xy / -view.z - uLens.xy;
      float beta = length(delta), thetaE = uLens.z;
      float shift = .5 * (sqrt(beta*beta + 4.*thetaE*thetaE) - beta);
      view.xy += delta / max(beta, .00001) * shift * -view.z;
    }
    gl_Position = projectionMatrix * view;
    gl_PointSize=clamp(aSize*uDpr,1.,10.);
    #include <logdepthbuf_vertex>
  }
`, /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_fragment>
  varying vec3 vTint;
  varying float vBrightness;
  uniform float uFade;
  void main() {
    #include <logdepthbuf_fragment>
    vec2 p=gl_PointCoord*2.-1.;
    float r2=dot(p,p);
    float coverage=exp(-2.25*r2)*(1.-smoothstep(.80,1.1,r2));
    gl_FragColor=vec4(vTint*vBrightness,coverage*uFade);
    ${outputColor}
  }
`)

function makeSky() {
  let state = 0x5281aaab
  const random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
  const directions = new Float32Array(count * 3)
  const tints = new Float32Array(count * 3)
  const sizes = new Float32Array(count)
  const amber = new Color('#ffa86d'), blue = new Color('#99c8ff')
  const white = new Color('#fff5de'), color = new Color()
  const [nx, ny, nz] = galacticNormal
  const equatorLength = Math.hypot(nx, ny)
  const ex = ny / equatorLength, ey = -nx / equatorLength

  for (let i = 0; i < count; i++) {
    const a = random() * Math.PI * 2
    // One fifth of the population traces the galaxy's stellar disk.
    const z = i % 5 === 0 ? (random() + random() - 1) * .20 : random() * 2 - 1
    const r = Math.sqrt(1 - z * z)
    const u = r * Math.cos(a), v = r * Math.sin(a)
    directions[i * 3] = u * ex - v * nz * ey + z * nx
    directions[i * 3 + 1] = u * ey + v * nz * ex + z * ny
    directions[i * 3 + 2] = -v * equatorLength + z * nz
    const temperature = random()
    if (temperature < .31) color.copy(amber).lerp(white, temperature / .31)
    else color.copy(white).lerp(blue, (temperature - .31) / .69)
    color.toArray(tints, i * 3)
    sizes[i] = .85 + 1.8 * random() ** 5 + 1.25 * random() ** 36
  }

  const points = starPoints(directions, tints, sizes, 'Champ étoilé · Repli')
  const haze = new Galaxy({ transparent: true, blending: AdditiveBlending, side: BackSide, depthWrite: false })
  const shell = new Mesh(new SphereGeometry(900, 48, 32), haze)
  shell.name = 'Voie lactée'
  shell.renderOrder = -8
  shell.frustumCulled = false
  const group = new Group()
  group.name = 'Ciel profond'
  group.renderOrder = -8
  group.add(shell, points)
  return { group, haze, shell, points, observed: null as ReturnType<typeof starPoints> | null, since: 0 }
}

function starPoints(directions: Float32Array, tints: Float32Array, sizes: Float32Array, name: string) {
  const geometry = new InstancedBufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(3), 3))
  geometry.setAttribute('aDirection', new InstancedBufferAttribute(directions, 3))
  geometry.setAttribute('aTint', new InstancedBufferAttribute(tints, 3))
  geometry.setAttribute('aSize', new InstancedBufferAttribute(sizes, 1))
  geometry.instanceCount = sizes.length
  const pointMaterial = new StarPoints({ transparent: true, depthWrite: false, blending: AdditiveBlending })
  const points = new Points(geometry, pointMaterial)
  points.name = name
  points.renderOrder = -7
  points.frustumCulled = false

  return points
}

function observedSky(rows: Float32Array) {
  const count = rows.length / 7
  const directions = new Float32Array(count * 3)
  const tints = new Float32Array(count * 3)
  const sizes = new Float32Array(count)
  for (let i = 0; i < count; i++) {
    const row = i * 7
    directions.set(rows.subarray(row, row + 3), i * 3)
    tints.set(rows.subarray(row + 3, row + 6), i * 3)
    sizes[i] = rows[row + 6]!
  }
  return starPoints(directions, tints, sizes, 'HYG · Étoiles visibles à l’œil nu')
}

export function Stars() {
  const sky = useMemo(makeSky, [])
  const lens = useMemo(() => new Vector3(), [])
  useEffect(() => () => {
    sky.shell.geometry.dispose()
    sky.points.geometry.dispose()
    sky.haze.dispose()
    sky.points.material.dispose()
    sky.observed?.geometry.dispose()
    sky.observed?.material.dispose()
  }, [sky])
  useFrame(({ camera, gl, clock }) => {
    const { L, focusWorld } = useScaleStore.getState()
    if (!sky.observed && L >= 3.7 && L < 19.9) {
      const rows = loadSky()
      if (rows) {
        sky.observed = observedSky(rows)
        sky.since = clock.elapsedTime
        sky.group.add(sky.observed)
      }
    }
    // Seen from inside the galaxy only: it fades as the whole Milky Way comes into view.
    // A visit shows the starry sky around the object, even at small scales.
    const visiting = useScaleStore.getState().visitWeight
    const fade = Math.max(skyToSpace(L) * (1 - smoothstep((L - 18.2) / 1.7)), visiting * (1 - smoothstep((L - 18.2) / 1.7)))
    sky.group.visible = fade > 0
    if (!sky.group.visible) return
    sky.group.position.copy(camera.position)
    sky.haze.uniforms.uFade!.value = fade
    const fraction = sky.observed ? smoothstep((clock.elapsedTime - sky.since) / .75) : 0
    const dpr = gl.getPixelRatio()
    const lensFade = blackHoleFade(L)
    lens.set(0, 0, 0)
    if (lensFade > 0) {
      const unit = 10 ** L, anchor = spacePosition('sagittarius-a')
      lens.set(anchor.x - focusWorld[0], anchor.y - focusWorld[1], anchor.z - focusWorld[2])
        .divideScalar(unit).applyMatrix4(camera.matrixWorldInverse)
      if (lens.z < -.01) {
        const depth = -lens.z
        lens.set(lens.x / depth, lens.y / depth, .57 * sagittarius.sizeMeters / unit / depth * lensFade)
      } else lens.set(0, 0, 0)
    }
    sky.points.visible = fraction < 1
    sky.points.material.uniforms.uFade!.value = fade * (1 - fraction)
    sky.points.material.uniforms.uDpr!.value = dpr
    sky.points.material.uniforms.uLens!.value.copy(lens)
    if (sky.observed) {
      sky.observed.material.uniforms.uFade!.value = fade * fraction
      sky.observed.material.uniforms.uDpr!.value = dpr
      sky.observed.material.uniforms.uLens!.value.copy(lens)
    }
  })
  return <primitive object={sky.group} />
}

