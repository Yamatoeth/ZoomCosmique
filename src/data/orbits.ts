export const AU = 1.495978707e11

export interface Orbit {
  id: string
  name: string
  /** Semi-major axis in astronomical units (circular orbits). */
  a: number
  /** Sidereal period in Earth years. */
  period: number
  color: string
  /** Glow diameter in CSS pixels. */
  size: number
  phase: number
}

export const orbits: readonly Orbit[] = [
  { id: 'mercure', name: 'Mercure', a: .387, period: .241, color: '#d6c2ae', size: 7, phase: 1.1 },
  { id: 'venus', name: 'Vénus', a: .723, period: .615, color: '#ffe3ac', size: 9, phase: 4.2 },
  { id: 'terre', name: 'Terre', a: 1, period: 1, color: '#8fc8ff', size: 9, phase: .4 },
  { id: 'mars', name: 'Mars', a: 1.524, period: 1.881, color: '#ff8d60', size: 8, phase: 2.6 },
  { id: 'jupiter', name: 'Jupiter', a: 5.203, period: 11.86, color: '#f3d2a2', size: 12, phase: 5.3 },
  { id: 'saturne', name: 'Saturne', a: 9.537, period: 29.46, color: '#f4e2b8', size: 11, phase: 3.4 },
  { id: 'uranus', name: 'Uranus', a: 19.19, period: 84.01, color: '#ace6e8', size: 10, phase: .9 },
  { id: 'neptune', name: 'Neptune', a: 30.07, period: 164.8, color: '#73a3e6', size: 10, phase: 2.0 },
]
