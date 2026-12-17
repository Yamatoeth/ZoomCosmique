// Nominal solar mass parameter GM☉ in m³/s² (IAU 2015) and exact c in m/s.
const gravitationalSolarMass = 1.3271244e20
const lightSpeed = 299_792_458
const schwarzschildDiameter = (solarMasses: number) => 4 * gravitationalSolarMass * solarMasses / lightSpeed ** 2

export const sagittarius = {
  id: 'sagittarius-a', name: 'Sagittarius A*', sizeMeters: schwarzschildDiameter(4.1e6),
  marker: { from: 20, to: 22.35 },
  /** Scale at which its card frames it: the galactic centre, where it really is. */
  scale: 21,
  fact: "At the center of the Milky Way, about 26,000 light-years away, this black hole has a mass of about 4.1 million Suns. Using r = 2GM/c² for a non-rotating black hole gives a horizon diameter of about 24 million km. The shadow observed by the EHT is larger than the horizon.",
  source: { title: 'Event Horizon Telescope, 2022', url: 'https://doi.org/10.3847/2041-8213/ac6674' },
}

export const m87 = {
  id: 'm87', name: 'M87*', sizeMeters: schwarzschildDiameter(6.5e9),
  marker: { from: 23.95, to: 25.55 },
  scale: 24.6,
  fact: "At the center of the galaxy M87 in the Virgo Cluster, the EHT estimates a mass of 6.5 billion Suns. Using r = 2GM/c² gives a non-rotating horizon diameter of about 38.4 billion km (257 AU).",
  source: { title: 'Event Horizon Telescope, 2019', url: 'https://doi.org/10.3847/2041-8213/ab0ec7' },
}
