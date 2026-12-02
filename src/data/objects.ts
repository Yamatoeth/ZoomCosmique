import { HELIOPAUSE, horizonsSource, LOCAL_CLOUD_RADIUS, PROXIMA_DISTANCE, SEDNA_APHELION, VOYAGER_REFERENCE_DISTANCE } from './interstellar'
import { HAND_LENGTH, PHONE_LENGTH } from './hikerPose'
import { m87, sagittarius } from './blackHoles'

export type GroundKind = 'human' | 'giraffe' | 'whale' | 'plane' | 'sequoia' | 'station' | 'trex' | 'diplodocus'
  | 'eiffel' | 'burj' | 'everest' | 'hurricane' | 'hand' | 'phone' | 'stadium'
export type SpaceKind = 'halley' | 'lune' | 'mercure' | 'mars' | 'venus' | 'terre'
  | 'neptune' | 'uranus' | 'saturne' | 'jupiter' | 'soleil' | 'betelgeuse' | 'sagittarius-a'
export type MicroKind = 'quark' | 'proton' | 'nucleus' | 'atom' | 'dna' | 'virus' | 'bacterium' | 'redcell'
  | 'hair' | 'sand' | 'ant' | 'coin' | 'helium' | 'xray' | 'gamma' | 'uranium' | 'tardigrade'
  | 'electron' | 'neutrino' | 'unification' | 'string' | 'planck'
export type CosmicKind = 'oort' | 'neighbours' | 'milkyway' | 'localgroup' | 'laniakea' | 'universe' | 'm87'
  | 'heliosphere' | 'voyager' | 'sedna' | 'proxima-distance' | 'local-cloud'
export type VisualKind = GroundKind | SpaceKind | MicroKind | CosmicKind

export type ScaleObject = {
  id: string
  name: string
  sizeMeters: number
  color?: string
  fact: string
  source?: { title: string; url: string }
  measure?: { label: string; badge: 'Limit' | 'Illustration' | 'Theoretical' | 'Hypothetical'; prefix?: string }
} & ({ layer: 'ground'; visual: GroundKind } | { layer: 'space'; visual: SpaceKind }
  | { layer: 'micro'; visual: MicroKind } | { layer: 'cosmic'; visual: CosmicKind })

const hbarCGeVMeters = 1.973269804e-16
// Total cross section at tree level for νₑ + e⁻ at 1 MeV, in m².
const neutrinoCrossSection = 7.17e-49
const planckLength = 1.616255e-35

export const deepMicroObjects = [
  { id: 'planck', name: "Planck length", sizeMeters: planckLength, layer: 'micro', visual: 'planck',
    measure: { label: "Theoretical scale", badge: 'Theoretical' },
    fact: "CODATA 2022 gives 1.616255(18) × 10⁻³⁵ m for √(ħG/c³). At this scale, quantum effects of gravity could become important and the classical idea of distance could break down. The foam on screen is a speculative illustration.",
    source: { title: "Planck length, CODATA 2022 · NIST", url: 'https://physics.nist.gov/cuu/pdf/JPCRD2022CODATA.pdf#page=45' } },
  { id: 'corde', name: "String (hypothetical)", sizeMeters: 1e-34, layer: 'micro', visual: 'string',
    measure: { label: "Illustrative marker", badge: 'Hypothetical', prefix: '≈ ' },
    fact: "In string theory, different vibration modes would correspond to different particles. No string has been observed. Its scale depends on the model and coupling. The vibrating loop sits a few Planck lengths across as an illustration for the tour.",
    source: { title: "Horowitz and Polchinski, 1997", url: 'https://arxiv.org/abs/hep-th/9707170' } },
  { id: 'unification', name: "Grand unification scale (theoretical)", sizeMeters: hbarCGeVMeters / 1e16, layer: 'micro', visual: 'unification',
    measure: { label: "Theoretical scale", badge: 'Theoretical', prefix: '≈ ' },
    fact: "In some models, the strong, weak, and electromagnetic interactions converge at an energy of roughly 10¹⁶ GeV. The associated length ħc/E here is about 2 × 10⁻³² m. The three colors illustrate this hypothetical convergence.",
    source: { title: "Amaldi, de Boer and Fürstenau, 1991", url: 'https://doi.org/10.1016/0370-2693(91)91641-8' } },
  { id: 'neutrino', name: "Neutrino (equivalent radius)", sizeMeters: Math.sqrt(neutrinoCrossSection / Math.PI), layer: 'micro', visual: 'neutrino',
    measure: { label: "Equivalent radius (cross section, 1 MeV)", badge: 'Illustration', prefix: '≈ ' },
    fact: "For a 1 MeV electron neutrino scattering off an electron at rest, the leading-order calculation gives σ ≈ 7.17 × 10⁻⁴⁹ m². The radius √(σ/π) is that of a disk with the same area. The neutrino’s size remains unknown. Billions of neutrinos pass through our bodies every second and almost none interact. The track is illustrative.",
    source: { title: "Tomalak and Hill, 2020 · sections 2.1 and 2.2", url: 'https://arxiv.org/abs/1907.03379' } },
  { id: 'electron', name: "Electron (upper limit)", sizeMeters: 1e-22, layer: 'micro', visual: 'electron',
    measure: { label: "Upper limit (radius)", badge: 'Limit', prefix: '< ' },
    fact: "The Standard Model treats the electron as a point particle. Dehmelt derived this bound by comparing the g − 2 measurement with theory, under an assumption about internal structure. The halo illustrates vacuum polarization.",
    source: { title: 'Dehmelt, Physica Scripta, 1988', url: 'https://doi.org/10.1088/0031-8949/1988/T22/016' } },
  { id: 'quark', name: "Quark (upper limit)", sizeMeters: 4.3e-19, layer: 'micro', visual: 'quark',
    measure: { label: "Upper limit (effective radius)", badge: 'Limit', prefix: '< ' },
    fact: "HERA data place the quark’s effective radius below 4.3 × 10⁻¹⁹ m at 95% confidence in the form-factor model studied. No size was measured. The halo and dot are illustrations.",
    source: { title: "ZEUS Collaboration, HERA, 2016", url: 'https://arxiv.org/abs/1604.01280' } },
] as const satisfies readonly ScaleObject[]

// Characteristic dimensions: standing height, body length, span or map width.
export const objects: readonly ScaleObject[] = [
  // Microscopic world, laid out at the hiker's feet.
  ...deepMicroObjects,
  { id: 'proton', name: 'Proton', sizeMeters: 1.68e-15, layer: 'micro', visual: 'proton', fact: "A proton has three valence quarks, two up quarks and one down quark, bound together by gluons." },
  { id: 'noyau', name: "Carbon nucleus", sizeMeters: 5.5e-15, layer: 'micro', visual: 'nucleus', fact: "Six protons and six neutrons are bound together by the strong interaction, the strongest known force." },
  { id: 'uranium', name: "Uranium-238 nucleus", sizeMeters: 1.5e-14, layer: 'micro', visual: 'uranium', fact: "Uranium-238 has 92 protons and 146 neutrons. The 15 fm diameter is an estimate. The spheres represent nucleons." },
  { id: 'gamma', name: "Gamma ray", sizeMeters: 1e-12, layer: 'micro', visual: 'gamma', fact: "A wavelength of 1 pm corresponds to a photon energy of about 1.24 MeV. The wave motion is slowed so you can see it." },
  { id: 'rayon-x', name: "X-ray", sizeMeters: 1e-11, layer: 'micro', visual: 'xray', fact: "An X-ray with a wavelength of 10 pm carries about 124 keV per photon. One cycle of the wave represents that length." },
  { id: 'helium', name: "Helium atom", sizeMeters: 6.2e-11, layer: 'micro', visual: 'helium', fact: "Neutral helium has two electrons. Its diameter of 62 pm is twice a commonly used calculated atomic radius of 31 pm." },
  { id: 'atome', name: "Hydrogen atom", sizeMeters: 1.06e-10, layer: 'micro', visual: 'atom', fact: "The dots sample the probability of finding the electron in its 1s state. The measurement is two Bohr radii. The small marker identifies the nucleus, about 60,000 times smaller." },
  { id: 'adn', name: "DNA double helix", sizeMeters: 2e-9, layer: 'micro', visual: 'dna', fact: "If stretched out, the DNA in a single human cell would be about two meters long." },
  { id: 'virus', name: 'Coronavirus', sizeMeters: 1.2e-7, layer: 'micro', visual: 'virus', fact: "The spikes on its surface help it attach to the cells it infects." },
  { id: 'bacterie', name: "E. coli bacterium", sizeMeters: 2e-6, layer: 'micro', visual: 'bacterium', fact: "It propels itself by rotating its flagella like tiny propellers." },
  { id: 'globule', name: "Red blood cell", sizeMeters: 7.5e-6, layer: 'micro', visual: 'redcell', fact: "It has no nucleus and can bend to slip through capillaries narrower than itself." },
  { id: 'cheveu', name: "Human hair thickness", sizeMeters: 7e-5, layer: 'micro', visual: 'hair', fact: "A human hair can be anywhere from 20 to 180 micrometers thick." },
  { id: 'tardigrade', name: 'Tardigrade', sizeMeters: 4e-4, layer: 'micro', visual: 'tardigrade', fact: "This tiny, eight-legged animal can survive the vacuum of space, extreme cold, and high doses of radiation when it dries out almost completely, a state called cryptobiosis. Some tardigrades survived exposure to the vacuum of space in 2007." },
  { id: 'sable', name: "Grain of sand", sizeMeters: 5e-4, layer: 'micro', visual: 'sand', fact: "A grain of sand measures between 0.06 and 2 mm. Most grains are made of quartz." },
  { id: 'fourmi', name: "Ant", sizeMeters: 4e-3, layer: 'micro', visual: 'ant', fact: "An ant can carry several times its own weight. At this scale, muscle strength is large relative to body mass." },
  { id: 'piece', name: "One-euro coin", sizeMeters: 2.325e-2, layer: 'micro', visual: 'coin', fact: "A one-euro coin is 23.25 mm across. A two-euro coin is 25.75 mm across." },
  { id: 'telephone', name: 'Smartphone', sizeMeters: PHONE_LENGTH, layer: 'ground', visual: 'phone', fact: "The hiker is holding a 15 cm phone. The measurement spans the full length of the body." },
  { id: 'main', name: "Human hand", sizeMeters: HAND_LENGTH, layer: 'ground', visual: 'hand', fact: "The 19 cm runs from the wrist crease to the tip of the extended middle finger. The hiker’s hand is curled around the phone." },
  { id: 'humain', name: "Human", sizeMeters: 1.7, layer: 'ground', visual: 'human', fact: "A single step already covers a substantial fraction of this height." },
  { id: 'girafe', name: "Giraffe", sizeMeters: 5.5, layer: 'ground', visual: 'giraffe', fact: "A giraffe’s long neck has seven cervical vertebrae, just like ours." },
  { id: 'trex', name: 'Tyrannosaurus rex', sizeMeters: 12.3, layer: 'ground', visual: 'trex', fact: "The specimen known as SUE is about 12.3 m long. Sue Hendrickson discovered it in South Dakota in 1990.", source: { title: "SUE the T. rex, Field Museum", url: 'https://www.fieldmuseum.org/blog/how-well-do-you-know-sue' } },
  { id: 'diplodocus', name: 'Diplodocus', sizeMeters: 26, layer: 'ground', visual: 'diplodocus', fact: "The skeleton used to describe Diplodocus carnegii is about 26 m long in its current mount at the Carnegie Museum.", source: { title: 'Taylor et al., Annals of Carnegie Museum, 2025', url: 'https://www.miketaylor.org.uk/dino/pubs/taylor-et-al-2025/TaylorEtAl2025--history-and-composition-of-the-Carnegie-Diplodocus.pdf' } },
  { id: 'baleine', name: "Blue whale", sizeMeters: 30, layer: 'ground', visual: 'whale', fact: "The blue whale propels itself through the water by beating its tail up and down." },
  { id: 'boeing', name: 'Boeing 747', sizeMeters: 70.7, layer: 'ground', visual: 'plane', fact: "The 747-400 is 70.7 m long. Its forward hump houses the upper deck, and four engines hang beneath the wings.", source: { title: "747-400 dimensions, Boeing", url: 'https://www.boeing.com/content/dam/boeing/boeingdotcom/commercial/airports/faqs/arcandapproachspeeds.pdf' } },
  { id: 'sequoia', name: "Giant sequoia", sizeMeters: 84, layer: 'ground', visual: 'sequoia', fact: "Its thick bark protects the living tissues of the trunk against heat." },
  { id: 'iss', name: "International Space Station", sizeMeters: 109, layer: 'ground', visual: 'station', fact: "For this comparison, the station floats about 180 m above ground. It actually orbits at about 400 km, and its solar panels track the Sun." },
  { id: 'stade', name: "Large stadium", sizeMeters: 270, layer: 'ground', visual: 'stadium', fact: "This generic stadium measures 270 m along its long axis. Its stands surround a 105 × 68 m soccer field with goals 7.32 m wide between the posts." },
  { id: 'eiffel', name: "Eiffel Tower", sizeMeters: 330, layer: 'ground', visual: 'eiffel', fact: "Its three platforms reach 57, 116, and 276 m. The antenna brings the total height to 330 m.", source: { title: "Eiffel Tower in figures", url: 'https://www.toureiffel.paris/fr/le-monument/chiffres-cle' } },
  { id: 'burj', name: 'Burj Khalifa', sizeMeters: 828, layer: 'ground', visual: 'burj', fact: "The tower’s wings step back as it rises." },
  { id: 'everest', name: "Mount Everest", sizeMeters: 8849, layer: 'ground', visual: 'everest', fact: "The height is measured from mean sea level." },
  { id: 'ouragan', name: "Hurricane", sizeMeters: 500000, layer: 'ground', visual: 'hurricane', fact: "The wall of clouds surrounding the eye concentrates especially violent winds." },
  { id: 'halley', name: "Halley’s Comet nucleus", sizeMeters: 11000, layer: 'space', visual: 'halley', fact: "The comet’s coma forms when ice in the nucleus releases gas and dust." },
  { id: 'lune', name: "Moon", sizeMeters: 3474000, layer: 'space', visual: 'lune', fact: "The dark plains are ancient lava flows. NASA’s Lunar Reconnaissance Orbiter mapped the Moon’s color and terrain." },
  { id: 'mercure', name: "Mercury", sizeMeters: 4879000, layer: 'space', visual: 'mercure', fact: "Mercury’s surface records countless collisions in its craters." },
  { id: 'mars', name: 'Mars', sizeMeters: 6779000, layer: 'space', visual: 'mars', fact: "Oxidized iron gives Mars its rusty color. The Viking orbiters began photographing its surface in 1976." },
  { id: 'venus', name: "Venus", sizeMeters: 12104000, layer: 'space', visual: 'venus', fact: "A thick blanket of cloud hides almost all of the surface in visible light." },
  { id: 'terre', name: "Earth", sizeMeters: 12742000, layer: 'space', visual: 'terre', fact: "Black Marble reveals city lights on Earth’s night side. The Moon and nearby planets are arranged in an arc so you can compare their diameters to Earth’s." },
  { id: 'neptune', name: 'Neptune', sizeMeters: 49244000, layer: 'space', visual: 'neptune', fact: "Methane in the atmosphere absorbs some of the red light." },
  { id: 'uranus', name: 'Uranus', sizeMeters: 50724000, layer: 'space', visual: 'uranus', fact: "The planet’s rotation axis is tilted so far that it appears to roll around the Sun." },
  { id: 'saturne', name: "Saturn", sizeMeters: 116460000, layer: 'space', visual: 'saturne', fact: "The rings contain countless pieces of ice, each orbiting the planet." },
  { id: 'jupiter', name: 'Jupiter', sizeMeters: 139820000, layer: 'space', visual: 'jupiter', fact: "The Great Red Spot is a vast storm. The Cassini mosaic shows the cloud bands observed during the December 2000 flyby." },
  { id: 'soleil', name: "Sun", sizeMeters: 1392700000, layer: 'space', visual: 'soleil', fact: "The granules on the Sun’s surface mark the tops of convection cells." },
  { ...sagittarius, layer: 'space', visual: 'sagittarius-a' },
  { id: 'betelgeuse', name: "Betelgeuse", sizeMeters: 1.06e12, layer: 'space', visual: 'betelgeuse', fact: "This red supergiant in Orion would extend beyond the orbit of Mars if placed at the center of the Solar System. It actually shines about 550 light-years away." },
  { ...m87, layer: 'cosmic', visual: 'm87' },
  // Cosmic structures, drawn by the cosmic layer at their real positions.
  { id: 'heliosphere', name: "Heliosphere", sizeMeters: 2 * HELIOPAUSE, layer: 'cosmic', visual: 'heliosphere',
    measure: { label: "Model diameter", badge: 'Illustration', prefix: '≈ ' },
    fact: "The heliosphere is the region carved out by the solar wind in interstellar space. Its boundary is the heliopause. Voyager 1 crossed it 121.6 AU from the Sun in 2012, and Voyager 2 crossed at about 119 AU in a different direction in 2018. The scene uses a sphere with a radius of 120 AU. Its actual shape is uncertain, and the distance to the heliopause varies with direction and solar activity.",
    source: { title: "Voyager measurements · Nature Astronomy", url: 'https://www.nature.com/articles/s41550-019-0920-y' } },
  { id: 'voyager-1', name: 'Voyager 1', sizeMeters: VOYAGER_REFERENCE_DISTANCE, layer: 'cosmic', visual: 'voyager',
    fact: "The spacecraft crossed the heliopause in 2012. The marker uses its heliocentric position and velocity from November 28, 2026, projected at constant velocity to the date of the visit.", source: horizonsSource },
  { id: 'sedna', name: "Sedna’s orbit", sizeMeters: SEDNA_APHELION, layer: 'cosmic', visual: 'sedna',
    fact: "Sedna follows a highly elongated orbit. Its barycentric orbital elements from November 28, 2026, place perihelion at about 76 AU and aphelion at about 937 AU.", source: horizonsSource },
  { id: 'proxima-distance', name: "Sun–Proxima Centauri", sizeMeters: PROXIMA_DISTANCE, layer: 'cosmic', visual: 'proxima-distance',
    fact: "Proxima Centauri is the closest star to the Sun. Its light takes about 4.24 years to reach us." },
  { id: 'nuage-local', name: "Local Interstellar Cloud", sizeMeters: 2 * LOCAL_CLOUD_RADIUS, layer: 'cosmic', visual: 'local-cloud',
    fact: "The Sun is passing through a thin cloud of interstellar gas. The haze illustrates a span of roughly 30 light-years. Its shape and density are schematic.",
    source: { title: "Redfield and Linsky, 2008", url: 'https://sethredfield.wescreates.wesleyan.edu/papers/redfield08a.pdf' } },
  { id: 'oort', name: "Oort Cloud", sizeMeters: 3e16, layer: 'cosmic', visual: 'oort', fact: "This reservoir of icy bodies supplies long-period comets and may extend to more than a light-year from the Sun." },
  { id: 'voisinage', name: "Nearby stars", sizeMeters: 3.8e17, layer: 'cosmic', visual: 'neighbours', fact: "The HYG catalog lists nearly 3,000 of the stars shown here, out to 80 light-years. The faintest, often red dwarfs, are difficult to catalog." },
  { id: 'voielactee', name: "Milky Way", sizeMeters: 9.5e20, layer: 'cosmic', visual: 'milkyway', fact: "The Sun is about 26,000 light-years from the center of the galaxy and takes about 230 million years to complete an orbit." },
  { id: 'groupelocal', name: "Local Group", sizeMeters: 9.5e22, layer: 'cosmic', visual: 'localgroup', fact: "The Milky Way and Andromeda are the two giant galaxies of the Local Group. They are approaching one another and may merge in a few billion years." },
  { id: 'laniakea', name: "Laniakea Supercluster", sizeMeters: 4.9e24, layer: 'cosmic', visual: 'laniakea', fact: "This supercluster was mapped using the motions of its galaxies. The sparse band in the 2MRS survey follows the Milky Way, where dust and stars obscure background galaxies. It is called the Zone of Avoidance." },
  { id: 'univers', name: "Observable universe", sizeMeters: 8.8e26, layer: 'cosmic', visual: 'universe', fact: "The cosmic microwave background was emitted 380,000 years after the Big Bang. The scene illustrates this background and the cosmic web. The blue and violet DESI galaxies and quasars are based on observations. Toggle each layer independently in the Catalog.", source: { title: "DESI DR1 spectroscopic survey", url: 'https://data.desi.lbl.gov/doc/releases/dr1/' } },
]

interface CalibrationCube {
  id: string
  sizeMeters: number
  color: string
}

export const cubes: readonly CalibrationCube[] = [
  { id: 'metre', sizeMeters: 1, color: '#60c4af' },
  { id: 'kilometre', sizeMeters: 1e3, color: '#8fbde8' },
  { id: 'megametre', sizeMeters: 1e6, color: '#d7b88a' },
  { id: 'gigametre', sizeMeters: 1e9, color: '#ad9ad9' },
]
