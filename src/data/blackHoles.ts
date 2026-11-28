// Nominal solar mass parameter GM☉ in m³/s² (IAU 2015) and exact c in m/s.
const gravitationalSolarMass = 1.3271244e20
const lightSpeed = 299_792_458
const schwarzschildDiameter = (solarMasses: number) => 4 * gravitationalSolarMass * solarMasses / lightSpeed ** 2

export const sagittarius = {
  id: 'sagittarius-a', name: 'Sagittarius A*', sizeMeters: schwarzschildDiameter(4.1e6),
  marker: { from: 20, to: 22.35 },
  fact: 'Au centre de la Voie lactée, à environ 26 000 années-lumière, ce trou noir a une masse d’environ 4,1 millions de Soleils. Avec r = 2GM/c² pour un trou noir sans rotation, le diamètre de l’horizon vaut environ 24 millions de km. L’ombre observée par l’EHT est plus large que l’horizon.',
  source: { title: 'Event Horizon Telescope, 2022', url: 'https://doi.org/10.3847/2041-8213/ac6674' },
}

export const m87 = {
  id: 'm87', name: 'M87*', sizeMeters: schwarzschildDiameter(6.5e9),
  marker: { from: 23.95, to: 25.55 },
  scale: 24.6,
  fact: 'Au cœur de la galaxie M87, dans l’amas de la Vierge, l’EHT estime sa masse à 6,5 milliards de Soleils. À partir de r = 2GM/c², son horizon sans rotation aurait un diamètre d’environ 38,4 milliards de km (257 UA).',
  source: { title: 'Event Horizon Telescope, 2019', url: 'https://doi.org/10.3847/2041-8213/ab0ec7' },
}
