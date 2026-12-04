import { Color, type MeshStandardMaterial } from 'three'
import { volumeNoise } from './terrainShaders'

/** Grain in geometry coordinates stays attached to the specimen through zoom and orbit. */
export function surfaceDetail(
  material: MeshStandardMaterial,
  tint: string,
  frequency: number,
  contrast: number,
  relief: number,
  stretch: [number, number, number] = [1, 1, 1],
) {
  material.onBeforeCompile = shader => {
    shader.uniforms.uGrainTint = { value: new Color(tint) }
    shader.uniforms.uGrainStretch = { value: stretch }
    shader.uniforms.uGrainFrequency = { value: frequency }
    shader.uniforms.uGrainContrast = { value: contrast }
    shader.uniforms.uGrainRelief = { value: relief }
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSurfacePoint;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSurfacePoint = position;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', /* glsl */ `#include <common>
        varying vec3 vSurfacePoint;
        uniform vec3 uGrainTint, uGrainStretch;
        uniform float uGrainFrequency, uGrainContrast, uGrainRelief;
        ${volumeNoise}
      `)
      .replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
        vec3 grainPoint = vSurfacePoint * uGrainStretch * uGrainFrequency;
        float footprint = max(length(dFdx(grainPoint)), length(dFdy(grainPoint)));
        float broad = cellNoise(grainPoint * .23);
        float detailWeight = 1. - smoothstep(.3, 1.2, footprint);
        float fine = mix(.5, cellNoise(grainPoint), detailWeight);
        float grain = .63 * broad + .37 * fine;
        diffuseColor.rgb = mix(diffuseColor.rgb, uGrainTint, uGrainContrast * smoothstep(.27, .73, grain));
      `)
      .replace('#include <roughnessmap_fragment>', /* glsl */ `#include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor + (grain - .5) * .24, .12, 1.);
      `)
      .replace('#include <normal_fragment_maps>', /* glsl */ `#include <normal_fragment_maps>
        // Surface gradient in view space, with derivatives measured in model units.
        vec3 viewX = dFdx(-vViewPosition), viewY = dFdy(-vViewPosition);
        vec3 tx = viewX / max(length(viewX), 1e-10);
        vec3 ty = viewY / max(length(viewY), 1e-10);
        vec3 r1 = cross(ty, normal), r2 = cross(normal, tx);
        float det = dot(tx, r1);
        float dhx = dFdx(grain) / max(length(dFdx(vSurfacePoint)), 1e-6);
        float dhy = dFdy(grain) / max(length(dFdy(vSurfacePoint)), 1e-6);
        vec3 gradient = (r1 * dhx + r2 * dhy) * sign(det) / max(abs(det), .35);
        normal = normalize(normal - gradient * uGrainRelief * detailWeight);
      `)
  }
  material.customProgramCacheKey = () => 'specimen-surface-grain'
  return material
}
