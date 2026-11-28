import { shaderMaterial } from '@react-three/drei'
import { AdditiveBlending, CatmullRomCurve3, Group, Mesh, PlaneGeometry, TubeGeometry, Vector3 } from 'three'
import { noise, outputColor, worldVertex } from '../terrainShaders'

const Glow = shaderMaterial({ uOpacity: 1, uTime: 0, uKind: 0, uWidth: 1 }, worldVertex, /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_fragment>
  varying vec3 vLocal;
  uniform float uOpacity, uTime, uKind, uWidth;
  ${noise}
  void main() {
    #include <logdepthbuf_fragment>
    vec2 p = vLocal.xy * (2. / uWidth);
    float r = length(p);
    vec3 color;
    if (uKind < .5) {
      float core = exp(-520. * r * r) + .24 * exp(-70. * r * r);
      float ripple = fbm(p * 9. + vec2(uTime * .32, -uTime * .18));
      float halo = exp(-4. * r * r) * (.17 + ripple * .68);
      color = core * vec3(1.4, 2.1, 2.7) + halo * vec3(.13, .58, .91);
    } else if (uKind < 1.5) {
      vec2 line = mat2(.94, -.34, .34, .94) * p;
      float head = mod(.92 * uTime + 1.35, 2.7) - 1.35;
      float travel = line.x - head;
      float pulse = (1. - smoothstep(.85, 1.3, abs(head))) * exp(-12. * travel * travel);
      float glow = .26 + .54 * pulse;
      color = glow * (exp(-4500. * line.y * line.y) + .4 * exp(-106. * line.y * line.y))
        * vec3(.23, .92, .83) * (1. - smoothstep(.58, .93, abs(line.x)));
    } else {
      vec3 ribbons = vec3(0.);
      for (int i = 0; i < 3; i++) {
        float a = float(i) * 2.094395 + .35 + .10 * sin(uTime * .5);
        vec2 q = mat2(cos(a), -sin(a), sin(a), cos(a)) * p;
        float bend = q.y - .27 * q.x * sin(4. * q.x - uTime * .65);
        float strand = exp(-36. * bend * bend) * smoothstep(-.18, .12, q.x);
        vec3 tint = i == 0 ? vec3(.17, 1.15, .86) : i == 1 ? vec3(1.22, .41, .14) : vec3(.67, .33, 1.24);
        ribbons += tint * strand * (.45 + .75 * fbm(q * 12. + uTime * .18));
      }
      color = ribbons * smoothstep(.03, .4, r) + vec3(1., .86, 1.35) * .95 * exp(-19. * r * r);
    }
    gl_FragColor = vec4(color, uOpacity * (1. - smoothstep(.73, .98, r)));
    ${outputColor}
  }
`)

function glow(kind: number, width: number) {
  const group = new Group()
  group.userData.measure = 1
  const material = new Glow({ transparent: true, depthWrite: false, blending: AdditiveBlending })
  material.uniforms.uKind!.value = kind
  material.uniforms.uWidth!.value = width
  group.add(new Mesh(new PlaneGeometry(width, width), material))
  return group
}

export const electron = () => glow(0, 1.18)
export const neutrino = () => glow(1, 1.34)
export const unification = () => glow(2, 1.32)

const Loop = shaderMaterial({ uOpacity: 1, uTime: 0 }, /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>
  varying float vLight;
  uniform float uTime;
  void main() {
    float angle = atan(position.y, position.x);
    float wave = 3. * angle - uTime * 3.8;
    vec3 point = position;
    point.xy *= 1. + .11 * sin(wave);
    point.z += .075 * cos(wave);
    vec3 viewNormal = normalize(normalMatrix * normal);
    vLight = .55 + .45 * abs(viewNormal.z);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(point, 1.);
    #include <logdepthbuf_vertex>
  }
`, /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_fragment>
  varying float vLight;
  uniform float uOpacity;
  void main() {
    #include <logdepthbuf_fragment>
    gl_FragColor = vec4(vec3(1.54, .86, 2.3) * vLight, uOpacity);
    ${outputColor}
  }
`)

export function stringLoop() {
  const group = new Group()
  group.userData.measure = 1
  const points = Array.from({ length: 64 }, (_, i) => {
    const a = i * 2 * Math.PI / 64
    return new Vector3(.5 * Math.cos(a), .42 * Math.sin(a), .045 * Math.sin(2 * a))
  })
  const geometry = new TubeGeometry(new CatmullRomCurve3(points, true), 128, .008, 8, true)
  const mesh = new Mesh(geometry, new Loop({ transparent: true, depthWrite: false }))
  mesh.rotation.set(.14, -.33, .3)
  group.add(mesh)
  return group
}

export const quantumFoam = /* glsl */ `
  // Smoothly moving Voronoi sites trace cell boundaries. Two layers with a
  // slowly changing warp give the illustration depth without frame-wise noise.
  float foamWalls(vec2 p, float time) {
    vec2 cell = floor(p), local = fract(p);
    float first = 8., second = 8.;
    for (int y = -1; y <= 1; y++) {
      for (int x = -1; x <= 1; x++) {
        vec2 o = vec2(float(x), float(y));
        vec2 id = cell + o;
        vec2 seed = vec2(hash(id), hash(id + vec2(31., 19.)));
        vec2 delta = o + .5 + .31 * sin(seed * 6.283 + time) - local;
        float d = dot(delta, delta);
        second = min(second, max(first, d));
        first = min(first, d);
      }
    }
    return 1. - smoothstep(.018, .115, second - first);
  }

  vec3 deepField(vec3 micro, vec2 p, float depth, float motion) {
    float time = motion * .30;
    float mist = fbm(p * 3.2 + vec2(2., -time * .08));
    float veil = smoothstep(.09, .8, depth);
    vec3 color = mix(micro, mix(vec3(.006, .003, .025), vec3(.041, .027, .113), mist), veil);
    float foam = smoothstep(.45, .96, depth);
    if (foam > 0.) {
      vec2 flow = vec2(fbm(p * 3.6 + time * .12), fbm(p * 3.6 + vec2(4.2, -time * .19))) - .5;
      vec2 field = (p + flow * .24) * mix(9., 5.8, foam);
      float walls = foamWalls(field, time);
      float filaments = foamWalls(field * 2.19 + 13., -time * 1.4);
      float light = smoothstep(.23, .74, fbm(field * .54 - time * .10));
      vec3 tint = mix(vec3(.105, .06, .38), vec3(.14, .65, .86), light);
      float fill = foam * foam * (.35 + .65 * foam);
      color += fill * (tint * walls * (.25 + 1.15 * light)
        + vec3(.16, .14, .42) * filaments * (.13 + .36 * light));
    }
    return color;
  }
`
