import { useRef } from 'react'
import { deepMicroObjects } from '../data/objects'

const nasa = 'https://www.nasa.gov/nasa-brand-center/images-and-media/'
const sources: [string, string, string, string, string?][] = [
  ['Terre de jour', 'Blue Marble Next Generation, NASA Earth Observatory et Reto Stöckli', 'https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-map/', 'Domaine public · NASA', nasa],
  ['Terre de nuit', 'Black Marble 2016, NASA Earth Observatory, Suomi NPP VIIRS et Miguel Román', 'https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/', 'Domaine public · NASA', nasa],
  ['Nuages terrestres', 'Blue Marble Clouds, NASA Goddard et Reto Stöckli', 'https://phys23p.sl.psu.edu/phys_anim/astro/parallax/cloud_combined_2048.jpg', 'Domaine public · NASA', nasa],
  ['Lune', 'CGI Moon Kit, NASA SVS, Ernie Wright, LRO/LROC et LOLA', 'https://svs.gsfc.nasa.gov/4720/', 'Domaine public · NASA', nasa],
  ['Mars', 'Mosaïque Viking MDIM 2.1, NASA/JPL/USGS', 'https://astrogeology.usgs.gov/search/map/mars_viking_colorized_global_mosaic_232m', 'Domaine public · USGS', 'https://www.usgs.gov/information-policies-and-instructions/copyrights-and-credits'],
  ['Jupiter', 'Cassini PIA07782, NASA/JPL/Space Science Institute', 'https://science.nasa.gov/photojournal/cassinis-best-maps-of-jupiter-cylindrical-map/', 'Politique de réutilisation du JPL', 'https://www.jpl.nasa.gov/jpl-image-use-policy/'],
  ['Étoiles', 'HYG Database 4.1, David Nash / Astronomy Nexus (Hipparcos, Yale, Gliese)', 'https://github.com/astronexus/HYG-Database', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/'],
  ['Couleur des étoiles', 'Température de Ballesteros et ajustement CIE de Wyman et al.', 'https://arxiv.org/abs/1201.1809', 'Fonctions de couleur CIE', 'https://jcgt.org/published/0002/02/01/'],
  ['Galaxies proches', '2MRS, Huchra et al. (2012), table 3 via NASA HEASARC', 'https://heasarc.gsfc.nasa.gov/W3Browse/galaxy-catalog/twomassrsc.html', 'Domaine public · données HEASARC', 'https://catalog.data.gov/dataset/2mass-redshift-survey-2mrs-catalog'],
  ['Voyager 1 et Sedna', 'Vecteur d’état et éléments orbitaux, NASA/JPL Horizons', 'https://ssd.jpl.nasa.gov/horizons/', 'Données publiques NASA/JPL', nasa],
  ['Orbites des planètes', 'E. M. Standish, « Keplerian Elements for Approximate Positions of the Major Planets », NASA/JPL', 'https://ssd.jpl.nasa.gov/planets/approx_pos.html', 'Données publiques NASA/JPL', nasa],
  ['Astéroïdes, comètes et planètes naines', 'Éléments orbitaux et diamètres, JPL Small-Body Database', 'https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html', 'Données publiques NASA/JPL', nasa],
  ['Nébuleuses et amas', 'Coordonnées SIMBAD (CDS) ; distances : Menten et al. 2007, Melis et al. 2014, Perryman et al. 1998, Smith 2006, Harris 2010', 'https://simbad.cds.unistra.fr/', 'Rendus en volume illustratifs'],
  ['Étoiles des amas ouverts', 'Pléiades, Hyades et Crèche : membres du catalogue HYG 4.1 sélectionnés par direction, distance et mouvement propre', 'https://github.com/astronexus/HYG-Database', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/'],
  ['Hydrogène', 'Distribution radiale, OpenStax', 'https://openstax.org/books/university-physics-volume-3/pages/8-1-the-hydrogen-atom', 'Référence pédagogique'],
  ['Noyaux', 'Taille et composition, OpenStax', 'https://openstax.org/books/college-physics/pages/31-3-substructure-of-the-nucleus', 'Référence pédagogique'],
  ['Hélium', 'Rayon atomique, CERN', 'https://indico.cern.ch/event/90787/sessions/113903/attachments/1093427/1559939/Helium_properties.pdf', 'Référence pédagogique'],
  ...deepMicroObjects.map(({ name, source, measure }): [string, string, string, string] =>
    [name, source.title, source.url, `${measure.label} · visuel illustratif`]),
  ['Conversion de l’énergie en longueur', 'Constante ħc, CODATA 2022 · NIST', 'https://physics.nist.gov/cgi-bin/cuu/Value?hbcmevf', 'Grande unification et section efficace du neutrino'],
  ['Héliopause', 'Mission interstellaire Voyager, NASA', 'https://science.nasa.gov/mission/voyager/interstellar-mission/', 'Référence NASA'],
  ['Nuage interstellaire local', 'Redfield et Linsky, 2008', 'https://sethredfield.wescreates.wesleyan.edu/papers/redfield08a.pdf', 'Article scientifique'],
  ['Terrain de football', 'Loi 1 sur le terrain de jeu, IFAB', 'https://www.theifab.com/laws/latest/the-field-of-play/', 'Dimensions des marquages et des buts'],
]

export function Credits() {
  const dialog = useRef<HTMLDialogElement>(null)
  return <>
    <button className="mode credits-link" type="button" aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>Crédits</button>
    <dialog className="credits" ref={dialog} aria-labelledby="credits-title">
      <h2 id="credits-title">Crédits et sources</h2>
      <ul>{sources.map(([name, credit, source, license, terms]) =>
        <li key={name}><strong>{name}</strong> · <a href={source}>{credit}</a> · {terms ? <a href={terms}>{license}</a> : license}</li>)}</ul>
      <p>Les distances 2MRS sont estimées à partir du décalage spectral. Le paysage, les autres surfaces, la Voie lactée et la toile cosmique lointaine sont procéduraux. En l’absence des fichiers, les surfaces, le ciel et l’univers local sont générés et le voisinage utilise 19 étoiles nommées.</p>
      <form method="dialog"><button className="mode">Fermer</button></form>
    </dialog>
  </>
}
