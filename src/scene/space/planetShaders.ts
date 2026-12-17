import { outputColor } from '../terrainShaders'
import { globeMap } from './planetTextures'

export const planetVertex = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>
  uniform vec3 uSunDirection;
  varying vec3 vLocal, vNormal, vWorld, vLocalSun;
  void main(){
    vLocal=position;
    vWorld=(modelMatrix*vec4(position,1.)).xyz;
    vNormal=normalize(mat3(modelMatrix)*normal);
    vLocalSun=normalize(uSunDirection*mat3(modelMatrix));
    // modelViewMatrix keeps double precision far from the origin (see worldVertex).
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    #include <logdepthbuf_vertex>
  }
`

const common = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_fragment>
  varying vec3 vLocal, vNormal, vWorld, vLocalSun;
  uniform vec3 uSunDirection, uDark, uLight;
  uniform float uOpacity, uTime, uSeed;
  uniform float uMapMix;
  uniform sampler2D uMap;
  ${globeMap}
  float hash31(vec3 p) {
    p=fract(p*.1031);
    p+=dot(p,p.yzx+33.33);
    return fract((p.x+p.y)*p.z);
  }
  float field(vec3 p){
    vec3 i=floor(p), f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(mix(hash31(i),hash31(i+vec3(1,0,0)),f.x),
                   mix(hash31(i+vec3(0,1,0)),hash31(i+vec3(1,1,0)),f.x),f.y),
               mix(mix(hash31(i+vec3(0,0,1)),hash31(i+vec3(1,0,1)),f.x),
                   mix(hash31(i+vec3(0,1,1)),hash31(i+1.),f.x),f.y),f.z);
  }
  float fbm3(vec3 p){
    float sum=0., weight=.53;
    for(int i=0;i<4;i++){
      sum+=field(p)*weight;
      p=p.yzx*2.07+vec3(9.2,4.7,13.1);
      weight*=.49;
    }
    return sum;
  }
  vec3 lightSurface(vec3 base, float ndl, float air) {
    float day=smoothstep(-.045,.94,ndl);
    float limb=pow(1.-clamp(dot(normalize(vNormal),normalize(cameraPosition-vWorld)),0.,1.),3.0);
    return base*(.052+1.18*day)+air*limb*(.21+.79*day)*sqrt(base);
  }
`

export const rockFragment = /* glsl */ `
  ${common}
  uniform float uRock;
  uniform float uReliefMix;
  uniform sampler2D uRelief;
  // Worley sites in a thin 3D shell project onto the sphere. The tangent
  // distance gives each impact a round bowl and rim, even across the poles.
  vec2 impacts(vec3 n, float scale, vec3 light){
    vec3 p=n*scale, cell=floor(p);
    float value=0., slope=0.;
    for(int x=-1;x<=1;x++)
    for(int y=-1;y<=1;y++)
    for(int z=-1;z<=1;z++){
      vec3 c=cell+vec3(float(x),float(y),float(z));
      vec3 h=vec3(hash31(c+uSeed),hash31(c+17.34+uSeed),hash31(c+52.17+uSeed));
      vec3 site=c+.14+.72*h;
      float radial=dot(site-p,n);
      vec3 tangent=p-site+radial*n;
      float radius=.12+.37*h.z*h.z;
      float r=length(tangent)/radius;
      float mask=1.-smoothstep(.23,.43,abs(radial));
      float rim=1.-smoothstep(.04,.22,abs(r-.91));
      float floorDepth=1.-smoothstep(.44,.9,r);
      value+=mask*(.18*rim-.22*floorDepth);
      slope+=mask*dot(tangent,light)/radius*(rim-.56*floorDepth);
    }
    return vec2(value,slope);
  }
  void main(){
    #include <logdepthbuf_fragment>
    vec3 n=normalize(vLocal), p=n*4.7+uSeed;
    vec3 localSun=normalize(vLocalSun);
    float ndl=dot(normalize(vNormal),normalize(uSunDirection));
    vec3 base=vec3(0.);
    if(uMapMix<1.){
      float plain=fbm3(p), detail=fbm3(p*9.4+plain*1.5);
      vec2 crater=impacts(n,8.3,localSun)+.52*impacts(n,24.,localSun);
      float colorField=smoothstep(.25,.73,plain+.17*(detail-.5));
      base=mix(uDark,uLight,colorField)*max(.35,.85+.35*detail+.95*crater.x);
      if(uRock>1.5 && uRock<2.5){
        float polar=smoothstep(.82,.975,abs(n.y)+.1*(plain-.5));
        base=mix(base,vec3(.72,.72,.66),polar);
      }
      ndl+=.46*crater.y*smoothstep(-.2,.18,ndl)*(1.-uMapMix);
    }
    vec2 uv=globeUV(n);
    if(uMapMix>0.) base=mix(base,sampleGlobe(uMap,uv).rgb*1.3,uMapMix);
    if(uReliefMix>0.){
      vec3 tangent=localSun-n*dot(localSun,n);
      float h=sampleGlobe(uRelief,uv).r;
      float hSun=sampleGlobe(uRelief,globeUV(normalize(n+.003*tangent))).r;
      ndl-=clamp((hSun-h)*3.,-.15,.15)*uReliefMix*smoothstep(-.17,.20,ndl);
    }
    gl_FragColor=vec4(lightSurface(base,ndl,uRock==2. ? .10 : .021),uOpacity);
    ${outputColor}
  }
`

const rings = /* glsl */ `
  float ringWave(float r, float frequency) {
    return sin(r*frequency)*(1.-smoothstep(1.,3.,fwidth(r)*frequency));
  }
  float ringOpacity(float r){
    float fine=ringWave(r,498.)*.055+ringWave(r,241.)*.10+ringWave(r,76.)*.07;
    float opacity=(.46+.28*smoothstep(.72,.86,r)+fine)
      *smoothstep(.585,.63,r)*(1.-smoothstep(1.16,1.202,r));
    opacity*=1.-.92*(1.-smoothstep(.005,.018,abs(r-.984)));
    opacity*=1.-.70*(1.-smoothstep(.002,.006,abs(r-1.127)));
    return opacity;
  }
`
export const ringFragment = /* glsl */ `
  ${common}
  ${rings}
  void main(){
    #include <logdepthbuf_fragment>
    float r=length(vLocal.xz);
    vec3 light=normalize(vLocalSun);
    float approach=max(0.,-dot(vLocal,light));
    float shadow=smoothstep(.455,.513,length(vLocal+approach*light));
    float strata=.5+.24*ringWave(r,76.)+.15*ringWave(r,241.)+.11*ringWave(r,498.);
    vec3 ice=mix(vec3(.30,.245,.18),vec3(.78,.70,.56),strata);
    gl_FragColor=vec4(ice*(.105+.9*shadow)*(.8+.2*abs(light.y)),ringOpacity(r)*uOpacity);
    ${outputColor}
  }
`

export const gasFragment = /* glsl */ `
  ${common}
  ${rings}
  uniform float uKind, uBandCount, uBandStrength;
  void main(){
    #include <logdepthbuf_fragment>
    vec3 n=normalize(vLocal);
    float latitude=asin(clamp(n.y,-1.,1.));
    float drift=.019*uTime+.21*sin(latitude*7.);
    vec2 polar=mat2(cos(drift),-sin(drift),sin(drift),cos(drift))*n.xz;
    vec3 q=vec3(polar.x,n.y,polar.y);
    vec3 base=vec3(0.);
    if(uMapMix<1.){
    float eddies=fbm3(q*4.+uSeed);
    float stream=fbm3(q*vec3(9.,34.,9.)+eddies*2.6+uSeed);
    float lat=latitude+.047*(eddies-.5)+.025*(stream-.5);
    float jets=.49+.20*sin(lat*uBandCount)+.12*sin(lat*uBandCount*2.09+.9)+.12*sin(lat*uBandCount*.43);
    jets+=.44*(field(vec3(lat*11.,uSeed,2.))-.5)+.42*(stream-.5);
    base=mix(uDark,uLight,smoothstep(.13,.85,jets)*uBandStrength+(1.-uBandStrength)*.48);
    if(uKind==0.){
      float ribbons=fbm3(q*vec3(5.,16.,5.)+vec3(eddies*3.,.9*sin(q.x*4.),q.y*2.));
      base=mix(uDark,uLight,smoothstep(.14,.78,.66*ribbons+.34*eddies));
    }
    if(uKind==1.){
      // A bounded vortex embedded in a southern jet, with a moving inner curl.
      float longitude=atan(q.x,q.z);
      vec2 eye=vec2((longitude+.27)/.34,(latitude+.34)/.117);
      float radius=length(eye)+.13*(stream-.5);
      float swirl=.5+.5*sin(19.*radius+atan(eye.y,eye.x)+4.*stream);
      vec3 storm=mix(vec3(.34,.073,.035),vec3(.71,.29,.13),.28+.44*swirl+.16*stream);
      base=mix(base,storm,1.-smoothstep(.72,1.12,radius));
    }
    if(uKind==4.){
      float spot=length(vec2((atan(q.x,q.z)-.38)/.32,(latitude+.40)/.095));
      base*=.72+.28*smoothstep(.5,1.2,spot+.18*stream);
      float cirrus=smoothstep(.57,.78,stream)*exp(-36.*abs(latitude-.32));
      base+=vec3(.21,.27,.31)*cirrus;
    }
    }
    if(uMapMix>0.){
      vec2 uv=globeUV(n);
      uv.x+=.003*uTime;
      base=mix(base,sampleGlobe(uMap,uv).rgb,uMapMix);
    }
    float ndl=dot(normalize(vNormal),normalize(uSunDirection));
    float ringShade=1.;
    if(uKind==2. && abs(vLocalSun.y)>.001){
      float t=-vLocal.y/vLocalSun.y;
      if(t>0.)ringShade-=.69*ringOpacity(length((vLocal+t*vLocalSun).xz));
    }
    gl_FragColor=vec4(lightSurface(base,ndl,.16)*ringShade,uOpacity);
    ${outputColor}
  }
`
