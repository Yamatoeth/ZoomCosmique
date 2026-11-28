import { shaderMaterial } from '@react-three/drei'
import { Mesh, SphereGeometry } from 'three'
import type { CosmicFeature } from '../../data/cosmicFeatures'
import { outputColor, worldVertex } from '../terrainShaders'
import { gaussian, PointCloud, random } from './builders'

const StellarSurface = shaderMaterial({ uFade: 0 }, worldVertex, /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_fragment>
  varying vec3 vLocal;
  uniform float uFade;
  void main() {
    #include <logdepthbuf_fragment>
    vec3 normal = normalize(vLocal);
    float light = .6 + .4 * max(0., dot(normal, normalize(vec3(-.4, .8, .55))));
    gl_FragColor = vec4(mix(vec3(.35, .65, 1.), vec3(.98, .98, 1.), light), uFade);
    ${outputColor}
  }
`)

/** Each model is built in units of the characteristic size shown in its card. */
export function cosmicFeatureModel(feature: CosmicFeature, seed: number) {
  const points = new PointCloud()
  const rand = random(seed)
  const model = feature.model

  if (model === 'white-dwarf' || model === 'pulsar') {
    const star = new Mesh(new SphereGeometry(.5, 40, 24), new StellarSurface({ transparent: true }))
    if (model === 'white-dwarf') return [star]
    for (const pole of [-1, 1]) {
      for (let i = 0; i < 330; i++) {
        const t = rand(), spread = .018 + t * .06
        const y = pole * (.45 + .47 * t)
        points.add(.5 * y + gaussian(rand) * spread, y, gaussian(rand) * spread, '#7dbdff', 2, .58 * (1 - t))
      }
    }
    return [star, points.build('Faisceaux illustratifs du pulsar')]
  }

  if (model === 'jet' || model === 'quasar') {
    for (let i = 0; i < 2850; i++) {
      const t = rand(), spread = .012 + t * .039
      const knots = .55 + .45 * Math.sin(32 * t) ** 2
      points.add(t - .5, .34 * t + gaussian(rand) * spread, gaussian(rand) * spread,
        rand() < .25 ? '#fcf3ed' : '#84bfff', 1.4 + 2.2 * rand() * knots, .8 * knots * (1 - .65 * t))
    }
    points.add(-.5, 0, 0, '#e5f0ff', model === 'quasar' ? 54 : 32, 1)
  } else if (model === 'cluster') {
    const merging = feature.id === 'pandore'
    for (let i = 0; i < 600; i++) {
      const angle = (i % 3) * Math.PI * 2 / 3
      const spread = merging ? .12 : .19
      const separation = merging ? .2 : 0
      points.add(Math.cos(angle) * separation + gaussian(rand) * spread,
        Math.sin(angle) * separation + gaussian(rand) * spread, gaussian(rand) * .14,
        rand() < .65 ? '#ffe3ba' : '#dbe4ff', 1.7 + 6 * rand() ** 4, .52 + .35 * rand())
    }
    if (merging) {
      arc(points, rand, -.16, .14, .11, .4, 2)
      arc(points, rand, .17, -.07, .12, 2.4, 4.4)
      arc(points, rand, .04, -.19, .1, -.7, .75)
    }
  } else {
    for (let i = 0; i < 900; i++) {
      points.add(gaussian(rand) * .09, gaussian(rand) * .065, gaussian(rand) * .03, '#ffc282', 2.2, .55)
    }
    arc(points, rand, 0, 0, .48, -.72, 4.8, 1100)
  }
  return [points.build(feature.name)]
}

function arc(cloud: PointCloud, rand: () => number, x: number, y: number, radius: number, start: number, end: number, count = 240) {
  for (let i = 0; i < count; i++) {
    const angle = start + rand() * (end - start)
    const r = radius * (1 + .075 * gaussian(rand))
    cloud.add(x + r * Math.cos(angle), y + .94 * r * Math.sin(angle), 0, '#89c8ff', 1.7 + 1.1 * rand(), .3 + .55 * rand())
  }
}
