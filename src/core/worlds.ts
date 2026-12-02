import { MAX_L, MIN_L } from './scaleMath'

export const DEEP_MICRO_FROM = -18
export const worlds = [
  { name: 'Beyond measurement', short: 'Beyond', color: 'var(--world-deep-micro)', from: MIN_L },
  { name: 'Microscopic world', short: 'Micro', color: 'var(--world-micro)', from: DEEP_MICRO_FROM },
  { name: 'Earth', short: 'Earth', color: 'var(--world-earth)', from: -2.75 },
  { name: 'Solar System', short: 'Solar', color: 'var(--world-solar)', from: 5 },
  { name: 'Stars', short: 'Stars', color: 'var(--world-stars)', from: 14 },
  { name: 'Galaxies', short: 'Galaxies', color: 'var(--world-galaxies)', from: 20.5 },
  { name: 'Universe', short: 'Universe', color: 'var(--world-universe)', from: 26 },
] as const

export function worldIndex(L: number) {
  for (let i = worlds.length - 1; i > 0; i--) {
    if (L >= worlds[i]!.from) return i
  }
  return 0
}

export const scalePercent = (L: number) => (MAX_L - L) / (MAX_L - MIN_L) * 100
