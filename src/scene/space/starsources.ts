import { shaderMaterial } from '@react-three/drei'
import { AdditiveBlending, Group, Mesh, PlaneGeometry, SphereGeometry } from 'three'
import { outputColor, worldVertex } from '../terrainShaders'

const starNoise = /* glsl */ `
  vec3 seed(vec3 p) {
    p = fract(p * vec3(.1031, .1030, .0973));
    p += dot(p, p.yxz + 33.33);
    return fract((p.xxy + p.yzz) * p.zyx);
  }
  float plasma(vec3 p) {
    vec3 cell = floor(p), f = fract(p);
    vec3 t = f * f * (3. - 2. * f);
    return mix(mix(mix(seed(cell).x, seed(cell + vec3(1,0,0)).x,t.x),
                   mix(seed(cell+vec3(0,1,0)).x,seed(cell+vec3(1,1,0)).x,t.x),t.y),
               mix(mix(seed(cell+vec3(0,0,1)).x,seed(cell+vec3(1,0,1)).x,t.x),
                   mix(seed(cell+vec3(0,1,1)).x,seed(cell+vec3(1,1,1)).x,t.x),t.y),t.z);
  }
  // Distance between the two nearest convection-cell centres darkens the seams.
  float convection(vec3 p, float time) {
    vec3 base=floor(p), local=fract(p);
    float first=9., second=9.;
    for(int z=-1; z<=1; z++) for(int y=-1; y<=1; y++) for(int x=-1; x<=1; x++) {
      vec3 neighbour=vec3(float(x),float(y),float(z));
      vec3 rnd=seed(base+neighbour);
      vec3 v=neighbour+.17+.62*rnd+.075*sin(6.283*rnd+time)-local;
      float d=dot(v,v);
      second=min(second,max(first,d)); first=min(first,d);
    }
    return smoothstep(.004,.32,second-first);
  }
`
const Photosphere = shaderMaterial({ uTime: 0, uOpacity: 1, uRed: 0 }, worldVertex, /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_fragment>
  uniform float uTime,uOpacity,uRed;
  varying vec3 vLocal,vScene;
  ${starNoise}
  void main() {
    #include <logdepthbuf_fragment>
    vec3 n=normalize(vLocal);
    float t=uTime*mix(.07,.032,uRed);
    vec3 p=n*mix(4.2,2.6,uRed);
    float flow=plasma(p+vec3(.13*t,7.,0.));
    float plume=.64*plasma(p*1.9+flow*1.7+vec3(0.,.11*t,0.))+.36*plasma(p*4.1+flow);
    vec3 cellDomain=n*mix(99.,11.,uRed)+2.3*flow;
    // A red supergiant has a few huge, diffuse convection cells: soften their seams.
    float seams=convection(cellDomain,t);
    float cells=mix(seams,pow(seams,.35)*.6+.4*plume,uRed);
    float fine=plasma(n*57.+plume*3.);
    float contrast=mix(.33,.22,uRed)*cells+mix(.47,.60,uRed)*plume+mix(.20,.18,uRed)*fine;
    float spots=smoothstep(.60,.80,flow)*smoothstep(.46,.70,plume);
    vec3 warm=mix(vec3(.92,.115,.009), vec3(.46,.017,.005),uRed);
    vec3 hot=mix(vec3(3.7,1.75,.34), vec3(2.05,.46,.075),uRed);
    vec3 light=mix(warm,hot,smoothstep(mix(.16,.05,uRed),mix(.90,.95,uRed),contrast));
    light*=1.-spots*mix(.59,.77,uRed);
    float viewing=clamp(dot(n,normalize(cameraPosition-vScene)),0.,1.);
    light*=.64+.36*pow(viewing,.42);
    gl_FragColor=vec4(light,uOpacity);
    ${outputColor}
  }
`)
const Corona = shaderMaterial({uTime: 0, uOpacity: 1, uRed: 0}, /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>
  varying vec2 vDisk;
  void main() {
    vec4 centre=modelViewMatrix*vec4(0.,0.,0.,1.);
    float diameter=length(modelMatrix[0].xyz);
    float radius=.5*diameter;
    float distance2=max(dot(centre.xyz,centre.xyz),radius*radius*1.01);
    // On the centre plane, the apparent limb of a perspective sphere exceeds R.
    float tangentFactor=inversesqrt(max(.01,1.-radius*radius/distance2));
    centre.xy+=position.xy*diameter*tangentFactor;
    vDisk=2.*position.xy;
    gl_Position=projectionMatrix*centre;
    #include <logdepthbuf_vertex>
  }
`, /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_fragment>
  varying vec2 vDisk;
  uniform float uTime,uOpacity,uRed;
  void main() {
    #include <logdepthbuf_fragment>
    float r=length(vDisk);
    if(r<.95 || r>1.62) discard;
    float a=atan(vDisk.y,vDisk.x);
    float t=uTime*.036;
    float veil=.52+.48*sin(11.*a+.7*sin(5.*a-t)+t);
    float stream=pow(.5+.5*cos(7.*a+2.*sin(3.*a+t)),3.);
    float filament=.65+.35*sin(63.*a+3.*sin(9.*a)-8.*r+t);
    float h=max(0.,r-1.);
    float halo=exp(-h*19.)*.68 + (.07+.21*stream)*filament*exp(-h*(5.+3.*veil));
    float alpha=halo*smoothstep(.95,1.0,r)*(1.-smoothstep(1.45,1.62,r))*uOpacity;
    vec3 glow=mix(vec3(2.1,.57,.09),vec3(1.5,.16,.03),uRed);
    gl_FragColor=vec4(glow,alpha);
    ${outputColor}
  }
`)

export function createStar(redGiant: boolean): Group {
  const group = new Group()
  const surface = new Photosphere({ transparent: true })
  const corona = new Corona({ transparent: true, depthWrite: false, blending: AdditiveBlending })
  surface.uniforms.uRed!.value = Number(redGiant)
  corona.uniforms.uRed!.value = Number(redGiant)
  const sphere = new Mesh(new SphereGeometry(.5, 96, 64), surface)
  const halo = new Mesh(new PlaneGeometry(1.62, 1.62), corona)
  sphere.name = 'Photosphère'
  halo.name = 'Couronne'
  halo.frustumCulled = false
  halo.renderOrder = 4
  group.add(sphere, halo)
  return group
}
