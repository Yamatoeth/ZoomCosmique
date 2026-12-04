import { NoColorSpace, RepeatWrapping, SRGBColorSpace, Texture, type ShaderMaterial } from 'three'
import { smoothstep } from '../../core/scaleMath'

export const textureUniforms = { uMap: null, uMapMix: 0 }
export const texturedPlanets = new Set(['lune', 'mars', 'jupiter', 'terre', 'europa', 'titan'])
/** File name of a body's surface map in public/textures. */
export const textureId = (id: string) => id === 'terre' ? 'terre-jour' : id

type Entry = { texture?: Texture; readyAt: number }
const textures = new Map<string, Entry>()

async function loadTexture(id: string, color: boolean) {
  const width = matchMedia('(pointer: coarse), (max-width: 700px)').matches ? 2048 : 4096
  const response = await fetch(`${import.meta.env.BASE_URL}textures/${id}-${width}.webp`)
  if (!response.ok) throw new Error(`Texture unavailable: ${id}`)
  const bitmap = await createImageBitmap(new Blob([await response.arrayBuffer()]), {
    imageOrientation: 'flipY', colorSpaceConversion: 'none',
  })
  const texture = new Texture(bitmap)
  texture.flipY = false
  texture.wrapS = RepeatWrapping
  texture.colorSpace = color ? SRGBColorSpace : NoColorSpace
  texture.needsUpdate = true
  return texture
}

export function blendTexture(material: ShaderMaterial, uniform: string, id: string, color = true) {
  let entry = textures.get(id)
  if (!entry) {
    const pending: Entry = { readyAt: 0 }
    textures.set(id, pending)
    void loadTexture(id, color).then(texture => {
      pending.texture = texture
      pending.readyAt = performance.now()
    }).catch(() => { /* The shader continues to render its procedural surface. */ })
    entry = pending
  }
  if (!entry.texture) return
  material.uniforms[uniform]!.value = entry.texture
  material.uniforms[`${uniform}Mix`]!.value = smoothstep((performance.now() - entry.readyAt) / 650)
}

export const globeMap = /* glsl */ `
  vec2 globeUV(vec3 n){
    return vec2(.5+atan(-n.z,n.x)/6.28318530718,.5+asin(clamp(n.y,-1.,1.))/3.14159265359);
  }
  vec4 sampleGlobe(sampler2D map, vec2 uv){
    vec2 dx=dFdx(uv),dy=dFdy(uv);
    dx.x-=round(dx.x);
    dy.x-=round(dy.x);
    return textureGrad(map,uv,dx,dy);
  }
`
