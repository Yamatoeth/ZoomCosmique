import { useRef } from 'react'
import { deepMicroObjects } from '../data/objects'

const nasa = 'https://www.nasa.gov/nasa-brand-center/images-and-media/'
const sources: [string, string, string, string, string?][] = [
  ['Earth by day', 'Blue Marble Next Generation, NASA Earth Observatory and Reto Stöckli', 'https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-map/', 'Public domain · NASA', nasa],
  ['Earth at night', 'Black Marble 2016, NASA Earth Observatory, Suomi NPP VIIRS and Miguel Román', 'https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/', 'Public domain · NASA', nasa],
  ['Earth’s clouds', 'Blue Marble Clouds, NASA Goddard and Reto Stöckli', 'https://phys23p.sl.psu.edu/phys_anim/astro/parallax/cloud_combined_2048.jpg', 'Public domain · NASA', nasa],
  ['Moon', 'CGI Moon Kit, NASA SVS, Ernie Wright, LRO/LROC and LOLA', 'https://svs.gsfc.nasa.gov/4720/', 'Public domain · NASA', nasa],
  ['Mars', 'Viking MDIM 2.1 mosaic, NASA/JPL/USGS', 'https://astrogeology.usgs.gov/search/map/mars_viking_colorized_global_mosaic_232m', 'Public domain · USGS', 'https://www.usgs.gov/information-policies-and-instructions/copyrights-and-credits'],
  ['Europa', 'Voyager and Galileo SSI global mosaic (500 m/pixel), USGS Astrogeology Science Center', 'https://astrogeology.usgs.gov/search/map/europa_voyager_galileo_ssi_global_mosaic_500m', 'Public domain · USGS', 'https://www.usgs.gov/information-policies-and-instructions/copyrights-and-credits'],
  ['Titan', 'Cassini ISS global mosaic at 938 nm (4 km/pixel), NASA/JPL/Space Science Institute and USGS. Near-infrared view beneath the haze, tinted orange', 'https://astrogeology.usgs.gov/search/map/titan_iss_p19658_mosaic_global_4km', 'Public domain · USGS', 'https://www.usgs.gov/information-policies-and-instructions/copyrights-and-credits'],
  ['James Webb Space Telescope', 'Sun–Earth L2 point and halo orbit, NASA', 'https://science.nasa.gov/mission/webb/orbit/', 'NASA reference'],
  ['Jupiter', 'Cassini PIA07782, NASA/JPL/Space Science Institute', 'https://science.nasa.gov/photojournal/cassinis-best-maps-of-jupiter-cylindrical-map/', 'JPL image use policy', 'https://www.jpl.nasa.gov/jpl-image-use-policy/'],
  ['Stars', 'HYG Database 4.1, David Nash / Astronomy Nexus (Hipparcos, Yale, Gliese)', 'https://github.com/astronexus/HYG-Database', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/'],
  ['Star colors', 'Ballesteros temperature formula and CIE fits by Wyman et al.', 'https://arxiv.org/abs/1201.1809', 'CIE color matching functions', 'https://jcgt.org/published/0002/02/01/'],
  ['Nearby galaxies', '2MRS, Huchra et al. (2012), table 3 via NASA HEASARC', 'https://heasarc.gsfc.nasa.gov/W3Browse/galaxy-catalog/twomassrsc.html', 'Public domain · HEASARC data', 'https://catalog.data.gov/dataset/2mass-redshift-survey-2mrs-catalog'],
  ['Pulsars', 'ATNF, Manchester et al. (2005), via NASA HEASARC', 'https://heasarc.gsfc.nasa.gov/w3browse/all/atnfpulsar.html', 'Estimated distances'],
  ['Supernova remnants', 'SNRcat, Ferrand and Safi-Harb (2012)', 'https://snrcat.physics.umanitoba.ca/', 'Sky positions and distance ranges'],
  ['Distant galaxies and quasars', 'DESI Collaboration (2026), Data Release 1', 'https://doi.org/10.3847/1538-3881/ae4c43', 'Sample derived from the survey · CC BY 4.0 and credits', `${import.meta.env.BASE_URL}data/desi-attribution.txt`],
  ['Voyager 1 and Sedna', 'State vector and orbital elements, NASA/JPL Horizons', 'https://ssd.jpl.nasa.gov/horizons/', 'NASA/JPL public data', nasa],
  ['Major moons and outbound spacecraft', 'Osculating elements and state vectors, NASA/JPL Horizons. Moon sizes from JPL planetary satellite physical parameters', 'https://ssd.jpl.nasa.gov/sats/phys_par/', 'NASA/JPL public data', nasa],
  ['Exoplanets', 'This research has made use of the NASA Exoplanet Archive, which is operated by the California Institute of Technology, under contract with NASA under the Exoplanet Exploration Program. Planetary Systems Composite Parameters table', 'https://exoplanetarchive.ipac.caltech.edu/', 'Acknowledgement policy', 'https://exoplanetarchive.ipac.caltech.edu/docs/acknowledge.html'],
  ['Planet orbits', 'E. M. Standish, “Keplerian Elements for Approximate Positions of the Major Planets,” NASA/JPL', 'https://ssd.jpl.nasa.gov/planets/approx_pos.html', 'NASA/JPL public data', nasa],
  ['Asteroids, comets, and dwarf planets', 'Orbital elements and diameters, JPL Small-Body Database', 'https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html', 'NASA/JPL public data', nasa],
  ['Nebulae and clusters', 'Coordinates from SIMBAD (CDS). Distances from Menten et al. 2007, Melis et al. 2014, Perryman et al. 1998, Smith 2006, and Harris 2010', 'https://simbad.cds.unistra.fr/', 'Illustrative 3D renderings'],
  ['Open cluster stars', 'Pleiades, Hyades, and Beehive Cluster members selected from HYG 4.1 by sky position, distance, and proper motion', 'https://github.com/astronexus/HYG-Database', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/'],
  ['Hydrogen', 'Radial distribution, OpenStax', 'https://openstax.org/books/university-physics-volume-3/pages/8-1-the-hydrogen-atom', 'Educational reference'],
  ['Atomic nuclei', 'Size and composition, OpenStax', 'https://openstax.org/books/college-physics/pages/31-3-substructure-of-the-nucleus', 'Educational reference'],
  ['Helium', 'Atomic radius, CERN', 'https://indico.cern.ch/event/90787/sessions/113903/attachments/1093427/1559939/Helium_properties.pdf', 'Educational reference'],
  ...deepMicroObjects.map(({ name, source, measure }): [string, string, string, string] =>
    [name, source.title, source.url, `${measure.label} · illustration`]),
  ['Converting energy to length', 'ħc constant, CODATA 2022 · NIST', 'https://physics.nist.gov/cgi-bin/cuu/Value?hbcmevf', 'Grand unification and neutrino cross section'],
  ['Heliopause', 'Voyager Interstellar Mission, NASA', 'https://science.nasa.gov/mission/voyager/interstellar-mission/', 'NASA reference'],
  ['Local Interstellar Cloud', 'Redfield and Linsky, 2008', 'https://sethredfield.wescreates.wesleyan.edu/papers/redfield08a.pdf', 'Research paper'],
  ['Soccer field', 'Law 1: The Field of Play, IFAB', 'https://www.theifab.com/laws/latest/the-field-of-play/', 'Dimensions of field markings and goals'],
]

export function Credits() {
  const dialog = useRef<HTMLDialogElement>(null)
  return <>
    <button className="mode credits-link" type="button" aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>Credits</button>
    <dialog className="credits" ref={dialog} aria-labelledby="credits-title">
      <h2 id="credits-title">Credits and sources</h2>
      <ul>{sources.map(([name, credit, source, license, terms]) =>
        <li key={name}><strong>{name}</strong> · <a href={source}>{credit}</a> · {terms ? <a href={terms}>{license}</a> : license}</li>)}</ul>
      <p>Distances in 2MRS and DESI are estimated from redshift. Use Layers to toggle the cosmic web illustration and the DESI survey independently. The landscape, other surfaces, and the diffuse disk of the Milky Way are generated procedurally.</p>
      <form method="dialog"><button className="mode">Close</button></form>
    </dialog>
  </>
}
