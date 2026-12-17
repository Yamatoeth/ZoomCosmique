export const noise = /* glsl */ `
  float hash(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * .1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }
  float noise2(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
               mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
  }
  float fbm(vec2 p) {
    mat2 turn = mat2(.8,.6,-.6,.8);
    float v = 0., a = .5;
    for(int i=0;i<4;i++) {
      v += a*noise2(p);
      p = turn*p*2.03 + vec2(17.3,9.2);
      a *= .5;
    }
    return v;
  }
`

// Terrain and orbital views share a continuous, seam-free field. Unit normals
// are sampled in 3D to avoid equirectangular stretching at the poles.
export const volumeNoise = /* glsl */ `
  float lattice(vec3 p) {
    p = fract(p*vec3(.1031,.11369,.13787));
    p += dot(p,p.yzx+19.19);
    return fract((p.x+p.y)*p.z);
  }
  float cellNoise(vec3 p) {
    vec3 i=floor(p), f=fract(p);
    f=f*f*(3.-2.*f);
    vec3 e=vec3(0.,1.,0.);
    return mix(mix(mix(lattice(i),lattice(i+e.yxx),f.x),
                   mix(lattice(i+e.xyx),lattice(i+e.yyx),f.x),f.y),
               mix(mix(lattice(i+e.xxy),lattice(i+e.yxy),f.x),
                   mix(lattice(i+e.xyy),lattice(i+1.),f.x),f.y),f.z);
  }
  float volumeFbm(vec3 p) {
    const mat3 turn=mat3(0.,.8,.6,-.8,.36,-.48,-.6,-.48,.64);
    float value=0., amplitude=.52;
    for(int i=0;i<4;i++) {
      value+=amplitude*cellNoise(p);
      p=turn*p*2.08+vec3(12.1,1.7,8.6);
      amplitude*=.49;
    }
    return value;
  }
`

export const atlas = /* glsl */ `
  ${volumeNoise}
  vec3 geography(vec3 n, out float land, out float elevation) {
    float base=.48*fbm(n.xz*4.+vec2(2.,17.))+.30*fbm(n.xy*5.+21.)+.22*fbm(n.zy*6.-7.);
    float ridge=volumeFbm(n*24.+vec3(7.,22.,4.));
    float relief=volumeFbm(n*116.+ridge*3.);
    elevation=base+.16*(volumeFbm(n*4.+vec3(4.,8.,11.))-.5)
      +.085*(ridge-.47)+.021*(relief-.48)+.05*smoothstep(.91,1.,n.y);
    land=smoothstep(.492,.496,elevation);
    float shelf=smoothstep(.447,.495,elevation);
    vec3 water=mix(vec3(.003,.026,.079),vec3(.032,.225,.27),shelf*shelf*shelf);
    float dry=smoothstep(.18,.77,ridge+.17*sin(n.y*9.));
    vec3 soil=mix(vec3(.036,.105,.053),vec3(.40,.32,.16),dry);
    float ranges=smoothstep(.55,.74,ridge)*smoothstep(.45,.66,relief);
    soil=mix(soil,vec3(.51,.47,.38),ranges);
    return mix(water,soil*(.66+.80*relief),land);
  }
`

export const worldVertex = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>
  varying vec3 vScene;
  varying vec3 vLocal;
  void main() {
    vLocal=position;
    vScene=(modelMatrix*vec4(position,1.)).xyz;
    // Project with modelViewMatrix, which three.js multiplies in double precision on the CPU.
    // Going through vScene in float32 breaks far from the origin (a visit puts the camera
    // ~2e5 units out): whole triangles of the camera-centred sky then flicker in and out.
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    #include <logdepthbuf_vertex>
  }
`
export const outputColor = /* glsl */ `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
`
export const groundFragment = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_fragment>
  varying vec3 vScene;
  uniform float uUnit, uOpacity, uSpace, uRadius;
  ${noise}
  ${atlas}
  vec3 localTerrain(vec2 metres, float macro) {
    float footprint=max(.0001,max(length(dFdx(metres)),length(dFdy(metres))));
    float turf=fbm(metres*.17+2.)*(1.-smoothstep(1.,12.,footprint));
    float grass=(noise2(metres*vec2(45.,13.))-.5)*(1.-smoothstep(.007,.05,footprint));
    float path=1.-smoothstep(.4,2.9,abs(metres.x+1.9+sin(metres.y*.09)*.9+metres.y*.24));
    vec3 soil=mix(vec3(.033,.073,.021),vec3(.27,.34,.082),clamp(.15*macro+1.15*turf+.32*grass,0.,1.));
    soil=mix(soil,vec3(.32,.23,.13)*(.75+.4*turf+.12*grass),path*.75);
    vec2 shadowUV=metres-vec2(.23,-.19);
    shadowUV=vec2(dot(shadowUV,vec2(.77,-.64)),dot(shadowUV,vec2(.64,.77)))*vec2(2.3,7.);
    soil*=1.-.65*exp(-dot(shadowUV,shadowUV));
    vec2 cell=(.5-abs(fract(metres)-.5))/max(fwidth(metres),vec2(.0001));
    soil+=vec3(.05,.07,.04)*(1.-smoothstep(0.,1.15,min(cell.x,cell.y)))*(1.-smoothstep(.025,.13,footprint))*.6;
    return soil;
  }
  vec3 valleyTerrain(vec2 metres, float macro) {
    vec2 valley=metres*.001;
    float woods=smoothstep(.44,.58,fbm(valley*2.5+vec2(17.,6.))+.085*(noise2(metres*.022)-.5));
    float channel=abs(valley.x-.22-.16*sin(valley.y*3.)-.055*sin(valley.y*10.+1.));
    float bank=smoothstep(.018,.029,channel);
    vec3 meadow=mix(vec3(.12,.205,.053),vec3(.32,.29,.11),fbm(valley*6.+macro));
    vec3 landscape=mix(meadow,vec3(.036,.093,.044),woods)*(.75+.5*macro);
    return mix(vec3(.026,.149,.161),landscape,bank);
  }
  void main() {
    #include <logdepthbuf_fragment>
    vec2 metres=vScene.xz*uUnit;
    float macro=fbm(metres*.00027+11.);
    float altitude=log(uUnit)/log(10.);
    vec3 soil=vec3(0.);
    if (altitude<2.6) soil=localTerrain(metres,macro);
    if (altitude>.8 && altitude<4.9) {
      soil=mix(soil,valleyTerrain(metres,macro),smoothstep(.8,2.6,altitude));
    }
    if (altitude>3.1) {
      float land,elevation;
      vec3 mapColor=geography(normalize(vec3(metres.x/6371000.,1.,metres.y/6371000.)),land,elevation);
      soil=mix(soil,mapColor*(.72+.48*macro),smoothstep(3.1,4.9,altitude));
    }
    float range=length(vScene-cameraPosition);
    float haze=(1.-exp(-range*.026))*(1.-uSpace);
    vec3 color=mix(soil,vec3(.57,.67,.65),haze);
    float edge=1.-smoothstep(.84,1.,length(vScene.xz)/uRadius);
    gl_FragColor=vec4(color,uOpacity*edge);
    ${outputColor}
  }
`
