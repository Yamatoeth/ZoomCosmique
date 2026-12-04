export const name = 'Tiny to Cosmic'
export const origin = 'https://tinytocosmic.com'
export const homeTitle = 'Tiny to Cosmic | Explore the Universe in 3D'
export const homeDescription = 'Explore the universe in an interactive 3D atlas: planets on their real orbits, nearby stars, the Milky Way and real galaxies, pulsars and quasars. Then zoom into the atom to see where humans fit.'

const pandaImage = {
  path: '/photos/observations/pandore.webp',
  alt: 'Infrared image of Pandora’s Cluster showing bright galaxies and thin gravitationally lensed arcs',
}
export const shareImage = pandaImage

type Reference = readonly [title: string, url: string]
type Section = readonly [heading: string, html: string]
export interface Guide {
  path: string
  title: string
  description: string
  summary: string
  action: readonly [href: string, label: string]
  sections: readonly Section[]
  links: readonly string[]
  sources: readonly Reference[]
}

const guide = '/guide/'
const scale = '/guide/scale-of-the-universe/'
const planck = '/guide/planck-length/'
const observable = '/guide/observable-universe/'
const desi = '/guide/desi-galaxy-map/'
const methods = '/guide/data-and-methods/'
const nist: Reference = ['NIST · CODATA recommended physical constants (2022)', 'https://physics.nist.gov/cuu/pdf/JPCRD2022CODATA.pdf#page=45']
const nasaSize: Reference = ['NASA · How big is space?', 'https://www.nasa.gov/science-research/astrophysics/how-big-is-space-we-asked-a-nasa-expert-episode-61/']
const desiRelease: Reference = ['DESI Collaboration · Data Release 1', 'https://doi.org/10.3847/1538-3881/ae4c43']
const desiCatalogs: Reference = ['DESI · DR1 Large-Scale Structure catalogs', 'https://data.desi.lbl.gov/doc/releases/dr1/#large-scale-structure-catalogs']
const hogg: Reference = ['David W. Hogg · Distance measures in cosmology', 'https://arxiv.org/abs/astro-ph/9905116']
const planckParameters: Reference = ['Planck Collaboration · Cosmological parameters', 'https://doi.org/10.1051/0004-6361/201833910']

export const guides: readonly Guide[] = [
  {
    path: guide,
    title: 'Field Guide',
    description: 'Read the science behind Tiny to Cosmic, from size comparisons and the Planck length to the observable universe and the DESI galaxy map.',
    summary: 'Learn how the sizes compare, what astronomers have measured and where the 3D atlas uses illustrations.',
    action: ['/', 'Explore in 3D'],
    sections: [],
    links: [scale, planck, observable, desi, methods],
    sources: [],
  },
  {
    path: scale,
    title: 'The Scale of the Universe',
    description: 'Compare the Planck length, hydrogen, Earth and the observable universe. Learn how a logarithmic zoom makes these sizes comparable.',
    summary: 'The Planck length and the diameter of the observable universe differ by nearly 62 orders of magnitude. Each order of magnitude is a factor of ten.',
    action: ['/', 'Compare sizes in 3D'],
    sections: [
      ['Four lengths on the same ruler', `
        <table><caption>Approximate reference lengths in meters</caption>
          <thead><tr><th scope="col">Reference</th><th scope="col">Length</th><th scope="col">What it represents</th></tr></thead>
          <tbody>
            <tr><th scope="row">Planck length</th><td>1.616 × 10<sup>−35</sup> m</td><td>A theoretical scale calculated from physical constants</td></tr>
            <tr><th scope="row">Hydrogen atom</th><td>1.06 × 10<sup>−10</sup> m</td><td>Two Bohr radii, a convention for this comparison</td></tr>
            <tr><th scope="row">Earth</th><td>1.276 × 10<sup>7</sup> m</td><td>Equatorial diameter</td></tr>
            <tr><th scope="row">Observable universe</th><td>8.8 × 10<sup>26</sup> m</td><td>Approximate present-day diameter</td></tr>
          </tbody>
        </table>
        <p>As a size comparison, Earth is roughly 10<sup>17</sup> times wider than two Bohr radii. The atlas models hydrogen as an electron probability cloud without a sharp edge.</p>`],
      ['How the zoom works', `<p>Moving one step on a base-ten logarithmic scale changes the visible height by a factor of ten. Moving three steps changes it by a factor of one thousand. Tiny to Cosmic displays the height visible at the current framing distance. An object’s own dimensions are listed on its information card.</p>`],
    ],
    links: [planck, observable, methods],
    sources: [nist, ['NASA · Earth facts', 'https://science.nasa.gov/earth/facts/'], nasaSize],
  },
  {
    path: planck,
    title: 'What Is the Planck Length?',
    description: 'The Planck length is approximately 1.616 × 10⁻³⁵ meters. Learn what this theoretical scale means and how the atlas represents it.',
    summary: 'The Planck length is approximately 1.616 × 10⁻³⁵ meters. It is a theoretical length scale defined by the reduced Planck constant, Newton’s gravitational constant and the speed of light.',
    action: ['/?object=planck', 'Visit the Planck length'],
    sections: [
      ['Where the number comes from', `<p>The formula is √(ℏG/c³). The CODATA 2022 recommended value is 1.616 255(18) × 10<sup>−35</sup> m, with the uncertainty driven by the measurement of the gravitational constant. Whether space has a smallest possible length is an open question.</p>`],
      ['What the visualization shows', `<p>The atlas marks the Planck length as a reference scale and uses an illustrative background. Nearby cards distinguish experimental bounds, equivalent lengths derived from other quantities and hypothetical objects. Read the label on each card before comparing its value with the diameter of a planet or an atom’s reference size.</p>`],
    ],
    links: [scale, methods],
    sources: [nist, ['Stanford Encyclopedia of Philosophy · Quantum gravity', 'https://plato.stanford.edu/entries/quantum-gravity/']],
  },
  {
    path: observable,
    title: 'How Big Is the Observable Universe?',
    description: 'The observable universe is roughly 93 billion light-years across. Learn how cosmic expansion and light travel define what we can see.',
    summary: 'The observable universe is roughly 93 billion light-years across today. Its radius is about 46 billion light-years, measured from Earth to the limit of what could have sent us a signal.',
    action: ['/?object=univers', 'Visit the observable universe'],
    sections: [
      ['Why the diameter exceeds 13.8 billion light-years', `<p>The universe is about 13.8 billion years old. While light from very distant sources was traveling toward us, space expanded. The present-day distance to the regions that emitted that light is consequently larger than the travel time expressed in light-years.</p>`],
      ['What lies at the limit of our view?', `<p>The observable region depends on where and when the observer looks. The size of the whole universe is unknown. The cosmic microwave background is the oldest light we can see directly. It comes from a period about 380,000 years after the Big Bang, when the universe became transparent to light.</p>`],
    ],
    links: [scale, desi],
    sources: [nasaSize, ['NASA · Webb and the Big Bang', 'https://science.nasa.gov/mission/webb/big-bang-q-and-a/'], hogg],
  },
  {
    path: desi,
    title: 'Explore the DESI Galaxy Map',
    description: 'Explore 119,000 galaxies and quasars from DESI Data Release 1. Learn how redshift determines their 3D positions and light travel times.',
    summary: 'This 3D map plots 94,000 galaxies and 25,000 quasars from DESI Data Release 1. The explorer shows galaxies in blue and quasars in violet. Select a point to read its redshift and estimated light travel time.',
    action: ['/?view=desi', 'Open the DESI map'],
    sections: [
      ['What does one point represent?', `<p>Each point is a spectroscopic target from DESI. Its placement combines the observed direction with a comoving distance estimated from its redshift. The two colors identify the two groups in the explorer and serve as a visual key.</p>`],
      ['Distance and light travel time', `<p>Comoving distance is the radial distance used to lay out the 3D map, defined with the present-day scale factor set to one. Lookback time is the elapsed time since the light was emitted. For quasar DESI 39627908980937348, the model gives about 16.9 billion light-years of comoving distance and 10.4 billion years of light travel.</p>`],
      ['Reading gaps in the map', `<p>The map is a sample from the DR1 large-scale structure catalogs. The sky coverage, target-selection rules and sampling affect which points appear. Sparse patches can reflect those choices as well as the actual distribution of galaxies. The explorer offers a separate illustrated cosmic web and microwave background layer.</p>`],
    ],
    links: [observable, methods],
    sources: [desiRelease, desiCatalogs, hogg, planckParameters, ['DESI license and acknowledgments', '/data/desi-attribution.txt']],
  },
  {
    path: methods,
    title: 'Data, Sources and Methods',
    description: 'See which datasets Tiny to Cosmic uses and how it distinguishes observations, model estimates and illustrations.',
    summary: 'Tiny to Cosmic combines public astronomical catalogs, documented calculations and illustrative 3D models. Object cards name their sources and give the measurement or estimate used by the explorer.',
    action: ['/', 'Open the interactive atlas'],
    sections: [
      ['Positions and catalog coverage', `<p>Planets follow JPL’s approximate Keplerian elements. Earth’s Moon and 38 other moons use osculating elements from JPL Horizons. JWST is drawn at the Sun–Earth L2 point, around which it actually loops on a halo orbit. The outbound spacecraft use Horizons state vectors extrapolated in a straight line after their last planetary flyby. Exoplanet systems come from the NASA Exoplanet Archive’s Planetary Systems Composite Parameters table. Nearby stars come from HYG. The 2MASS Redshift Survey maps nearby galaxies. Galactic pulsars use ATNF via NASA HEASARC, and supernova remnants use SNRcat. The explorer plots these Galactic sources in 3D when a distance estimate is available. The DESI layer uses an independently selectable sample of spectroscopic targets.</p>`],
      ['Calculating model distances', `<p>For DESI, Tiny to Cosmic converts spectroscopic redshift to comoving distance and lookback time under a flat ΛCDM model with H₀ = 67.4 km/s/Mpc and Ωₘ = 0.315. It rotates sky directions from equatorial coordinates into the scene’s Galactic frame. The visual sample uses fixed quotas per tracer type and sky region and omits repeated target identifiers.</p>`],
      ['Recognizing illustrations', `<p>Photographs display their image credits. The diffuse Milky Way, the illustrated cosmic web and the 3D appearance of many individual objects use procedural visuals. A measured direction or distance can accompany an illustrative rendering. At subatomic scales some cards display limits or theoretical lengths, identified on the card.</p>`],
    ],
    links: [desi, scale, planck],
    sources: [
      ['NASA/JPL Horizons', 'https://ssd.jpl.nasa.gov/horizons/'],
      ['NASA Exoplanet Archive', 'https://exoplanetarchive.ipac.caltech.edu/'],
      ['HYG Database', 'https://github.com/astronexus/HYG-Database'],
      ['NASA HEASARC · 2MASS Redshift Survey', 'https://heasarc.gsfc.nasa.gov/W3Browse/galaxy-catalog/twomassrsc.html'],
      ['NASA HEASARC · ATNF pulsar catalog', 'https://heasarc.gsfc.nasa.gov/w3browse/all/atnfpulsar.html'],
      ['Ferrand and Safi-Harb · SNRcat', 'https://snrcat.physics.umanitoba.ca/'],
      desiRelease, planckParameters,
    ],
  },
]
