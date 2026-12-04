import { DEEP_MICRO_FROM, worlds } from '../core/worlds'
import type { tourStops } from './tour'

export const tourNarration = {
  planck: "The Planck length is a theoretical scale where quantum gravity could become important. The foam illustrates that idea. The hiker is about 10³⁵ times larger. This is where the tour ends.",
  corde: "This loop illustrates a hypothetical string. None has been observed. We show it here at a few Planck lengths.",
  unification: "At this theoretical scale, some models predict that three interactions converge. The three colors illustrate that idea.",
  neutrino: "The neutrino’s size is unknown. Its equivalent radius comes from the scattering cross section for a 1 MeV neutrino and an electron.",
  electron: "Under certain assumptions, the g − 2 measurement gives an upper limit on the electron’s radius. The halo is illustrative.",
  quark: "HERA collisions place an upper limit on the quark’s effective radius in the model tested. The drawing illustrates that bound.",
  proton: "This is a proton. Its valence quarks, two up quarks and one down quark, are bound together by gluons.",
  uranium: "The uranium-238 nucleus holds 92 protons and 146 neutrons in a diameter estimated at 15 femtometers.",
  'rayon-x': "One cycle of this wave illustrates the wavelength of an X-ray, here 10 picometers.",
  atome: "This cloud of dots shows where the electron in a hydrogen atom is most likely to be detected.",
  adn: "This double helix is about two nanometers wide. Uncoiled, the DNA from one human cell would stretch nearly two meters.",
  virus: "The spikes on the coronavirus are proteins that help it attach to a cell.",
  globule: "This flexible disk carries oxygen and can change shape to squeeze through narrower capillaries.",
  tardigrade: "A tardigrade measures a fraction of a millimeter. Some tardigrades survive extreme conditions by drying out almost completely.",
  fourmi: "At just a few millimeters long, this ant can carry several times its own weight.",
  telephone: "The hiker’s 15-centimeter phone is the first step down.",
  humain: "We start beside a hiker 1.70 meters tall. Every scale on this tour is measured against them. Let’s head out into space.",
  'humain-retour': "We are back beside the hiker. The observable universe is about 5 × 10²⁶ times their height. Now let’s go the other way, into the very small.",
  trex: "This tyrannosaur matches the size of SUE, whose skeleton is about 12 meters long.",
  diplodocus: "From snout to tail, Carnegie Museum’s Diplodocus stretches about 26 meters.",
  baleine: "The blue whale shown here is a few meters longer than the Diplodocus. It swims by beating its tail up and down.",
  boeing: "The Boeing 747 is nearly 71 meters from nose to tail. The hump houses a second deck.",
  iss: "The station is shown close to the ground for comparison. Its orbit is actually about 400 kilometers above Earth.",
  stade: "Between the stands, the soccer field is 105 meters long.",
  eiffel: "The Eiffel Tower’s third platform reaches 276 meters. The antenna brings the tower’s full height to 330 meters.",
  everest: "Everest rises 8,849 meters above sea level.",
  ouragan: "The cloud wall around the eye of this hurricane holds its most violent winds.",
  terre: "The Moon and rocky planets are shown near Earth so you can compare their diameters.",
  mars: "Mars gets its rusty color from iron oxides on its surface.",
  jupiter: "Winds shape Jupiter’s bands. The Great Red Spot is a vast storm.",
  soleil: "The bright granules on the Sun’s surface reveal convection driven by heat from below.",
  'sagittarius-a': "Sagittarius A-star appears beside the Sun for size comparison. It is actually at the center of the Milky Way.",
  betelgeuse: "This is Betelgeuse, about 550 light-years away. If it replaced the Sun, its surface would extend past the orbit of Mars.",
  heliosphere: "The solar wind forms the heliosphere. Voyager 1 crossed its boundary, the heliopause, in 2012. The sphere gives a sense of its scale.",
  'proxima-distance': "Light from Proxima Centauri, the nearest star to the Sun, takes about four years and three months to reach us.",
  voisinage: "Thousands of points near the Sun are plotted at the positions of stars in the HYG catalog.",
  voielactee: "The Milky Way spans roughly 100,000 light-years. The Sun is in the disk, around 26,000 light-years from the center.",
  'sagittarius-centre': "Here is Sagittarius A-star at its actual position, far from the Sun at the center of the Milky Way.",
  groupelocal: "The Milky Way and Andromeda are the largest galaxies in the Local Group, which also includes many dwarf galaxies.",
  'm87-vierge': "This is M87’s black hole, in the galaxy of the same name at the heart of the Virgo Cluster.",
  laniakea: "Astronomers mapped Laniakea by following galaxy motions. At this scale, galaxies form long filaments around large voids.",
  univers: "The DESI survey measures the positions of distant galaxies and quasars. The cosmic microwave background is light emitted about 380,000 years after the Big Bang.",
} satisfies Record<(typeof tourStops)[number]['narration'], string>

const transitions = [
  { scale: worlds[2].from, direction: -1, text: "We are entering the microscopic world, where grains and cells fill the scene." },
  { scale: DEEP_MICRO_FROM, direction: -1, text: "This is the limit of the size measurements shown on the tour. Further in, you will find bounds, conventions, and theoretical scales." },
  { scale: DEEP_MICRO_FROM, direction: 1, text: "As we zoom back out, we return to experimentally measurable sizes, including the proton’s diameter." },
  { scale: worlds[3].from, direction: 1, text: "The atmosphere thins as we move away. The sky darkens and Earth’s curvature comes into view." },
  { scale: worlds[4].from, direction: 1, text: "Beyond the heliopause lies interstellar space. Much farther out, the comets in the Oort Cloud are still bound by the Sun’s gravity." },
  { scale: 19.3, direction: 1, text: "The Sun’s neighborhood becomes a small feature in the disk of our galaxy, the Milky Way." },
  { scale: 21.4, direction: 1, text: "Beyond the Milky Way, neighboring galaxies come into view, including Andromeda and the Magellanic Clouds." },
  { scale: 26.7, direction: 1, text: "We are approaching the observable horizon, the limit of the regions whose light has had time to reach us." },
] as const

export function crossedTransitions(from: number, to: number) {
  if (to === from) return []
  return transitions.filter(cue => cue.direction === 1
    ? from < cue.scale && to >= cue.scale
    : from > cue.scale && to <= cue.scale)
}

export function readingTime(text: string) {
  return Math.min(8000, Math.max(2800, 900 + text.length * 41))
}
