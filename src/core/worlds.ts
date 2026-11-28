import { MAX_L, MIN_L } from './scaleMath'

export const DEEP_MICRO_FROM = -18
export const worlds = [
  { name: 'Au-delà du mesurable', short: 'Au-delà', color: 'var(--world-deep-micro)', from: MIN_L },
  { name: 'Monde microscopique', short: 'Micro', color: 'var(--world-micro)', from: DEEP_MICRO_FROM },
  { name: 'Terre', short: 'Terre', color: 'var(--world-earth)', from: -2.75 },
  { name: 'Système solaire', short: 'Solaire', color: 'var(--world-solar)', from: 5 },
  { name: 'Étoiles', short: 'Étoiles', color: 'var(--world-stars)', from: 14 },
  { name: 'Galaxies', short: 'Galaxies', color: 'var(--world-galaxies)', from: 20.5 },
  { name: 'Univers', short: 'Univers', color: 'var(--world-universe)', from: 26 },
] as const

export function worldIndex(L: number) {
  for (let i = worlds.length - 1; i > 0; i--) {
    if (L >= worlds[i]!.from) return i
  }
  return 0
}

export const scalePercent = (L: number) => (MAX_L - L) / (MAX_L - MIN_L) * 100
