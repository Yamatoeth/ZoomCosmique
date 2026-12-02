import type { ObservationPhoto } from './deepSky'

export const photoRights = {
  ccBy: { label: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/' },
  ccBy2: { label: 'CC BY 2.0', url: 'https://creativecommons.org/licenses/by/2.0/' },
  ccBySa: { label: 'CC BY-SA 4.0', url: 'https://creativecommons.org/licenses/by-sa/4.0/' },
  ccBySa3: { label: 'CC BY-SA 3.0', url: 'https://creativecommons.org/licenses/by-sa/3.0/' },
  esa: { label: 'CC BY-SA IGO 3.0', url: 'https://creativecommons.org/licenses/by-sa/3.0/igo/' },
  nasa: { label: "NASA usage guidelines", url: 'https://www.nasa.gov/nasa-brand-center/images-and-media/' },
  publicDomain: { label: "Public domain", url: 'https://creativecommons.org/publicdomain/mark/1.0/' },
}

export interface CatalogPhoto extends ObservationPhoto {
  rights?: keyof typeof photoRights
  note?: string
  assetId?: string
}

export const observationPhotos: Readonly<Partial<Record<string, CatalogPhoto>>> = {
  sirius: {
    url: 'https://esahubble.org/images/heic0516a/',
    credit: 'NASA, ESA, H. Bond (STScI), and M. Barstow (University of Leicester)',
    note: "Sirius A and B seen by Hubble", assetId: 'sirius-b',
    alt: "Bright Sirius A and its companion Sirius B, the tiny dot at lower left",
  },
  proxima: {
    url: 'https://esahubble.org/images/potw1343a/', credit: 'ESA/Hubble & NASA',
    note: "Proxima Centauri seen by Hubble",
    alt: "Proxima Centauri appears as a bright point with diffraction spikes",
  },
  epseri: {
    url: 'https://commons.wikimedia.org/wiki/File:Epsilon_Eridani_ALMA_Image.png',
    credit: 'ALMA (ESO/NAOJ/NRAO)/Mark Booth', rights: 'ccBySa',
    note: "ALMA millimeter observations of the debris disk",
    alt: "ALMA map showing the debris belt and Epsilon Eridani as a dot in the center",
  },
  alphacen: {
    url: 'https://esahubble.org/images/potw1635a/', credit: 'ESA/Hubble & NASA',
    note: "Alpha Centauri A and B seen by Hubble",
    alt: "The bright stars Alpha Centauri A on the left and Alpha Centauri B on the right",
  },
  barnard: {
    url: 'https://www.eso.org/public/images/eso1837d/',
    credit: 'ESO/Digitized Sky Survey 2 Acknowledgement: Davide De Martin',
    note: "Three exposures showing the star’s apparent motion",
    alt: "Star field with three differently colored dots showing Barnard’s Star on three dates",
  },
  ross128: {
    url: 'https://www.eso.org/public/images/eso1736b/',
    credit: 'Digitized Sky Survey 2. Acknowledgement: Davide De Martin',
    note: "Field around Ross 128, at the center of the image",
    alt: "Star field around Ross 128, with several positions of the star overlaid in the center",
  },
  vega: {
    url: 'https://science.nasa.gov/asset/hubble/vega-webb-compass-image/',
    credit: 'NASA, ESA, CSA, STScI, K. Su (University of Arizona), A. Gáspár (University of Arizona)', rights: 'nasa',
    note: "Vega’s dust disk seen in infrared by Webb",
    alt: "Infrared map of the dust disk around Vega with a scale bar",
  },
  wolf359: {
    url: 'https://commons.wikimedia.org/wiki/File:Wolf359.jpg', credit: 'Klaus Hohmann', rights: 'publicDomain',
    note: "Wolf 359 is the orange dot just above the center",
    alt: "Star field with Wolf 359 as the small orange dot just above center",
  },
  '61cyg': {
    url: 'https://commons.wikimedia.org/wiki/File:61_Cygni_Proper_Motion.gif',
    credit: 'IndividusObservantis', rights: 'ccBySa3',
    note: "From a series showing the motion of 61 Cygni",
    alt: "The two stars of 61 Cygni photographed in their surrounding star field",
  },
  epsind: {
    url: 'https://esawebb.org/images/weic2421a/',
    credit: 'ESA/Webb, NASA, CSA, STScI, E. Matthews (Max Planck Institute for Astronomy)',
    note: "Webb shows the planet Epsilon Indi Ab with the starlight blocked.",
    alt: "Infrared image showing Epsilon Indi Ab next to the circle blocking its star",
  },
  globule: {
    url: 'https://commons.wikimedia.org/wiki/File:SEM_blood_cells.jpg',
    credit: 'Bruce Wetzel and Harry Schaefer, National Cancer Institute', rights: 'publicDomain',
    note: "Scanning electron microscopy",
    alt: "Dimpled red blood cells among white blood cells and platelets",
  },
  bacterie: {
    url: 'https://commons.wikimedia.org/wiki/File:E._coli_Bacteria_(7316101966).jpg',
    credit: 'NIAID', rights: 'ccBy2',
    note: "Scanning electron microscopy",
    alt: "Elongated, rod-shaped Escherichia coli bacteria",
  },
  virus: {
    url: 'https://wwwn.cdc.gov/phil/Details.aspx?pid=23336',
    credit: 'CDC/Cynthia S. Goldsmith and A. Tamin', rights: 'publicDomain',
    note: "Transmission electron microscopy of SARS-CoV-2",
    alt: "Micrograph of SARS-CoV-2 particles with small projections around their edges",
  },
  mercure: {
    url: 'https://science.nasa.gov/resource/colors-of-the-innermost-planet-view-1/',
    credit: 'NASA/Johns Hopkins University Applied Physics Laboratory/Carnegie Institution of Washington', rights: 'nasa',
    note: "Enhanced-color MESSENGER mosaic",
    alt: "Mercury’s disk showing craters and regions of different colors",
  },
  venus: {
    url: 'https://science.nasa.gov/photojournal/venus-from-mariner-10/',
    credit: 'NASA/JPL-Caltech', rights: 'nasa',
    note: "View from Mariner 10",
    alt: "Venus wrapped in a thick blanket of cloud",
  },
  terre: {
    url: 'https://science.nasa.gov/earth/earth-observatory/the-blue-marble-from-apollo-17-1133/',
    credit: 'NASA Johnson Space Center', rights: 'nasa',
    note: "Earth photographed by Apollo 17",
    alt: "Earth’s disk showing Africa, Madagascar, and Antarctica below the clouds",
  },
  mars: {
    url: 'https://science.nasa.gov/photojournal/global-color-views-of-mars/',
    credit: 'NASA/JPL/USGS', rights: 'nasa',
    note: "Enhanced-color Viking 1 mosaic",
    alt: "Mars with its bright north polar cap, the Tharsis volcanoes, and Valles Marineris",
  },
  jupiter: {
    url: 'https://science.nasa.gov/resource/cassini-jupiter-portrait/',
    credit: 'NASA/JPL/Space Science Institute', rights: 'nasa',
    note: "Natural-color Cassini mosaic",
    alt: "Jupiter showing its cloud bands and the Great Red Spot",
  },
  saturne: {
    url: 'https://science.nasa.gov/photojournal/ringworld-waiting/',
    credit: 'NASA/JPL/Space Science Institute', rights: 'nasa',
    note: "Natural-color view from Cassini",
    alt: "Saturn and its rings photographed by Cassini on approach",
  },
  uranus: {
    url: 'https://esahubble.org/images/heic2113d/',
    credit: 'NASA, ESA, A. Simon (Goddard Space Flight Center), and M.H. Wong (University of California, Berkeley) and the OPAL team',
    note: "Hubble observation from 2021",
    alt: "Blue-green Uranus with a much brighter north polar region",
  },
  neptune: {
    url: 'https://esahubble.org/images/heic2113e/',
    credit: 'NASA, ESA, A. Simon (Goddard Space Flight Center), and M.H. Wong (University of California, Berkeley) and the OPAL team.',
    note: "Hubble observation from 2021",
    alt: "Neptune with a dark spot in the northern hemisphere",
  },
  pleiades: {
    url: 'https://commons.wikimedia.org/wiki/File:The_Pleiades_M45_with_Majestic_Dust_(ann22042ab).jpg',
    credit: 'Mohamed Usama/IAU OAE', alt: "Bright Pleiades stars surrounded by veils of blue dust",
  },
  hyades: {
    url: 'https://commons.wikimedia.org/wiki/File:The_Hyades_star_cluster_(noirlab2018e).jpg',
    credit: 'NOIRLab/NSF/AURA/Digitized Sky Survey 2', alt: "Wide-field view of the stars of the Hyades cluster in Taurus",
  },
  praesepe: {
    url: 'https://commons.wikimedia.org/wiki/File:Praesepe_or_Beehive_Cluster_in_the_constellation_Cancer.jpg',
    credit: 'Pithecanthropus4152', rights: 'ccBySa', alt: "Stars of the Beehive Cluster scattered across Cancer",
  },
  'hercule-amas': {
    url: 'https://esahubble.org/images/potw1011a/',
    credit: 'ESA/Hubble and NASA', alt: "Thousands of tightly packed stars at the heart of the Hercules globular cluster",
  },
  'omega-centauri': {
    url: 'https://www.eso.org/public/images/ntt/',
    credit: 'ESO', alt: "Star field near the center of the Omega Centauri globular cluster",
  },
  '47-toucan': {
    url: 'https://www.eso.org/public/images/eso1302a/',
    credit: 'ESO/M.-R. Cioni/VISTA Magellanic Cloud survey.', alt: "47 Tucanae and its central concentration of stars",
  },
  ceres: {
    url: 'https://science.nasa.gov/photojournal/enhanced-color-view-of-ceres-at-opposition/',
    credit: 'NASA/JPL-Caltech/UCLA/MPS/DLR/IDA', rights: 'nasa',
    note: "Enhanced-color view from Dawn",
    alt: "Ceres and its craters, including the bright deposits in Occator crater",
  },
  pluton: {
    url: 'https://science.nasa.gov/resource/pluto-in-true-color/',
    credit: 'NASA/Johns Hopkins University Applied Physics Laboratory/Southwest Research Institute', rights: 'nasa',
    alt: "Pluto’s disk with its pale heart-shaped region, photographed by New Horizons",
  },
  eris: {
    url: 'https://science.nasa.gov/asset/hubble/hubble-view-of-eris-and-dysnomia-unannotated/',
    credit: 'NASA, ESA, and M. Brown (California Institute of Technology)', rights: 'nasa',
    note: "Hubble cannot resolve the surface",
    alt: "Eris appears as a bright point, with its moon Dysnomia to the left",
  },
  haumea: {
    url: 'https://commons.wikimedia.org/wiki/File:Haumea_Hubble.png',
    credit: 'Hubble (programme 13873, Darin Ragozzine), traitement Renerpho', rights: 'publicDomain',
    note: "Hubble cannot resolve the surface",
    alt: "Haumea and its moons appear as bright points in a Hubble image",
  },
  makemake: {
    url: 'https://esahubble.org/images/opo1618b/',
    credit: 'NASA, ESA, and A. Parker and M. Buie (Southwest Research Institute)',
    note: "Hubble cannot resolve the surface",
    alt: "Makemake appears as a bright point alongside its fainter moon",
  },
  'halley-comete': {
    url: 'https://commons.wikimedia.org/wiki/File:Comet_Halley_ARC-1986-AC86-0720-4~orig.jpg',
    credit: 'NASA/Kuiper Airborne Observatory', rights: 'publicDomain',
    alt: "Halley’s Comet and its tail photographed during the 1986 passage",
  },
  'hale-bopp': {
    url: 'https://commons.wikimedia.org/wiki/File:Comet_Hale-Bopp.jpg',
    credit: 'Mkfairdpm', rights: 'ccBySa3', alt: "Comet Hale-Bopp and its blue ion tail in April 1997",
  },
  '67p': {
    url: 'https://commons.wikimedia.org/wiki/File:Comet_67P_on_15_June_2015_–_NavCam.jpg',
    credit: 'ESA/Rosetta/NAVCAM', rights: 'esa', alt: "Portrait of Comet 67P’s nucleus photographed by Rosetta",
  },
  encke: {
    url: 'https://science.nasa.gov/photojournal/a-tale-of-two-comets-encke/',
    credit: 'NASA/Johns Hopkins University Applied Physics Laboratory/Carnegie Institution of Washington/Southwest Research Institute',
    rights: 'nasa', alt: "Encke’s Comet and its tail observed by the MESSENGER spacecraft",
  },
  'sagittarius-a': {
    url: 'https://www.eso.org/public/images/eso2208-eht-mwa/',
    credit: 'EHT Collaboration', note: "Image reconstructed from radio observations",
    alt: "Glowing orange ring of material around the shadow of Sagittarius A*",
  },
}
