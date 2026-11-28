import { atlas, noise, outputColor, volumeNoise } from '../terrainShaders'
import { globeMap } from './planetTextures'

const earthMap = /* glsl */ `
  ${globeMap}
  vec3 geographicDirection(vec3 n){
    // Local +Y is above the French Alps. +X is east and +Z is south there.
    float lat=radians(45.9),lon=radians(6.9);
    float c=cos(lat),s=sin(lat),x=cos(lon),z=sin(lon);
    return mat3(vec3(-z,0.,-x),vec3(c*x,s,-c*z),vec3(s*x,-c,-s*z))*n;
  }
`

export const earthFragment = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_fragment>
  varying vec3 vLocal, vScene;
  uniform vec3 uSun;
  uniform float uOpacity, uOrbital, uGeography, uMapMix, uNightMix;
  uniform sampler2D uMap,uNight;
  ${noise}
  ${atlas}
  ${earthMap}
  void main(){
    #include <logdepthbuf_fragment>
    vec3 n=normalize(vLocal), eye=normalize(cameraPosition-vScene);
    vec2 uv=globeUV(geographicDirection(n));
    float land=0.,elevation=0.,ice=0.;
    float blend=uGeography*uMapMix;
    vec3 albedo=vec3(0.);
    if(blend<1.){
      albedo=geography(n,land,elevation);
      ice=smoothstep(.90,.99,abs(n.y)+.105*(cellNoise(n*36.)-.5));
      albedo=mix(albedo,vec3(.65,.79,.82),ice*uOrbital);
    }
    if(blend>0.){
      vec3 observed=sampleGlobe(uMap,uv).rgb;
      albedo=mix(albedo,observed*1.3,blend);
      land=mix(land,smoothstep(.004,.035,observed.r-.42*observed.b),blend);
      ice*=1.-blend;
    }
    float cosine=dot(n,uSun);
    float day=smoothstep(-.12,.13,cosine);
    float diffuse=.10*day+.98*max(cosine,0.);
    vec3 color=albedo*mix(1.,.023+diffuse,uOrbital);
    float gloss=pow(max(dot(reflect(-uSun,n),eye),0.),72.);
    color+=vec3(.78,.74,.63)*gloss*(1.-land)*(1.-ice)*day*uOrbital;
    float nightBlend=uGeography*uNightMix;
    if (cosine<.14) {
      vec3 lights=vec3(0.);
      if(nightBlend<1. && land>.1){
        float coast=1.-smoothstep(.497,.58,elevation);
        float settlement=smoothstep(.54,.73,volumeFbm(n*51.+8.));
        float street=cellNoise(n*890.);
        float lod=1.-smoothstep(.02,.05,length(fwidth(n)));
        lights=vec3(2.15,.99,.30)*smoothstep(.64,.88,street)*settlement*(.25+.75*coast)*land*(1.-ice)*lod;
      }
      if(nightBlend>0.){
        vec3 night=sampleGlobe(uNight,uv).rgb;
        lights=mix(lights,vec3(1.7,1.13,.65)*max(0.,night.r-.027),nightBlend);
      }
      color+=lights*(1.-day)*uOrbital;
    }
    float rim=pow(1.-max(dot(n,eye),0.),3.5);
    color+=vec3(.07,.25,.53)*rim*(.03+.72*day)*uOrbital;
    gl_FragColor=vec4(color,uOpacity);
    ${outputColor}
  }
`

export const cloudFragment = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_fragment>
  varying vec3 vLocal;
  uniform vec3 uSun;
  uniform float uTime,uOpacity,uMapMix;
  uniform sampler2D uMap;
  ${volumeNoise}
  ${earthMap}
  void main(){
    #include <logdepthbuf_fragment>
    vec3 n=normalize(vLocal);
    float filament=0.,cover=0.;
    if(uMapMix<1.){
      float turn=.009*uTime+.32*sin(5.*n.y);
      vec3 p=n;
      p.xz=mat2(cos(turn),-sin(turn),sin(turn),cos(turn))*n.xz;
      vec3 warp=vec3(cellNoise(p*3.+8.),cellNoise(p*3.-6.),cellNoise(p*3.+20.))-.5;
      vec3 flow=p*6.+warp*3.;
      float front=volumeFbm(flow);
      float wisps=volumeFbm(flow*4.6+vec3(2.,uTime*.009,0.));
      filament=1.-abs(2.*wisps-1.);
      cover=smoothstep(.48,.66,front+.14*(filament-.65));
    }
    if(uMapMix>0.){
      vec2 uv=globeUV(geographicDirection(n));
      uv.x+=.00035*uTime;
      float cloud=sampleGlobe(uMap,uv).r;
      filament=mix(filament,cloud,uMapMix);
      cover=mix(cover,smoothstep(.06,.82,cloud),uMapMix);
    }
    float alpha=cover*(.40+.52*filament)*uOpacity;
    if(alpha<.003) discard;
    float sun=dot(n,uSun);
    float light=.025+.16*smoothstep(-.1,.13,sun)+.96*max(0.,sun);
    vec3 color=mix(vec3(.58,.71,.80),vec3(.98,1.,1.),filament)*light;
    gl_FragColor=vec4(color,alpha);
    ${outputColor}
  }
`

export const atmosphereFragment = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_fragment>
  varying vec3 vLocal,vScene;
  uniform vec3 uSun;
  uniform float uOpacity;
  void main(){
    #include <logdepthbuf_fragment>
    vec3 n=normalize(vLocal);
    float grazing=abs(dot(n,normalize(cameraPosition-vScene)));
    // Back faces are depth-tested against the solid globe. Path length
    // increases inward from the outer edge of this thin scattering shell.
    float thickness=smoothstep(0.,.20,grazing)*(1.-smoothstep(.191,.195,grazing));
    float sun=smoothstep(-.24,.40,dot(n,uSun));
    gl_FragColor=vec4(vec3(.12,.46,1.18),uOpacity*thickness*(.07+.78*sun));
    ${outputColor}
  }
`
