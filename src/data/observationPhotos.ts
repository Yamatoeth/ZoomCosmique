import type { ObservationPhoto } from './deepSky'

export const photoRights = {
  ccBy: { label: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/' },
  ccBy2: { label: 'CC BY 2.0', url: 'https://creativecommons.org/licenses/by/2.0/' },
  ccBySa: { label: 'CC BY-SA 4.0', url: 'https://creativecommons.org/licenses/by-sa/4.0/' },
  ccBySa3: { label: 'CC BY-SA 3.0', url: 'https://creativecommons.org/licenses/by-sa/3.0/' },
  esa: { label: 'CC BY-SA IGO 3.0', url: 'https://creativecommons.org/licenses/by-sa/3.0/igo/' },
  nasa: { label: 'Conditions NASA', url: 'https://www.nasa.gov/nasa-brand-center/images-and-media/' },
  publicDomain: { label: 'Domaine public', url: 'https://creativecommons.org/publicdomain/mark/1.0/' },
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
    note: 'Sirius A et Sirius B vues par Hubble', assetId: 'sirius-b',
    alt: 'Sirius A, très brillante, et sa compagne Sirius B, petit point en bas à gauche',
  },
  proxima: {
    url: 'https://esahubble.org/images/potw1343a/', credit: 'ESA/Hubble & NASA',
    note: 'Proxima du Centaure vue par Hubble',
    alt: 'Proxima du Centaure apparaît comme un point lumineux entouré d’aigrettes de diffraction',
  },
  epseri: {
    url: 'https://commons.wikimedia.org/wiki/File:Epsilon_Eridani_ALMA_Image.png',
    credit: 'ALMA (ESO/NAOJ/NRAO)/Mark Booth', rights: 'ccBySa',
    note: 'Observation millimétrique du disque de débris par ALMA',
    alt: 'Carte ALMA montrant la ceinture de débris et Epsilon Eridani comme un point au centre',
  },
  alphacen: {
    url: 'https://esahubble.org/images/potw1635a/', credit: 'ESA/Hubble & NASA',
    note: 'Alpha du Centaure A et B vues par Hubble',
    alt: 'Alpha du Centaure A à gauche et Alpha du Centaure B à droite, toutes deux très brillantes',
  },
  barnard: {
    url: 'https://www.eso.org/public/images/eso1837d/',
    credit: 'ESO/Digitized Sky Survey 2 Acknowledgement: Davide De Martin',
    note: 'Trois prises pour montrer le déplacement apparent de l’étoile',
    alt: 'Champ étoilé avec trois points de couleurs différentes correspondant à l’étoile de Barnard à trois dates',
  },
  ross128: {
    url: 'https://www.eso.org/public/images/eso1736b/',
    credit: 'Digitized Sky Survey 2. Acknowledgement: Davide De Martin',
    note: 'Champ autour de Ross 128, au centre de l’image',
    alt: 'Champ d’étoiles autour de Ross 128, avec plusieurs positions de l’étoile superposées au centre',
  },
  vega: {
    url: 'https://science.nasa.gov/asset/hubble/vega-webb-compass-image/',
    credit: 'NASA, ESA, CSA, STScI, K. Su (University of Arizona), A. Gáspár (University of Arizona)', rights: 'nasa',
    note: 'Disque de poussière de Véga observé en infrarouge par Webb',
    alt: 'Carte infrarouge du disque de poussière autour de Véga, avec une barre d’échelle',
  },
  wolf359: {
    url: 'https://commons.wikimedia.org/wiki/File:Wolf359.jpg', credit: 'Klaus Hohmann', rights: 'publicDomain',
    note: 'Wolf 359 est le point orangé juste au-dessus du centre',
    alt: 'Champ étoilé dont le petit point orangé au-dessus du centre est Wolf 359',
  },
  '61cyg': {
    url: 'https://commons.wikimedia.org/wiki/File:61_Cygni_Proper_Motion.gif',
    credit: 'IndividusObservantis', rights: 'ccBySa3',
    note: 'Image extraite d’une série montrant le mouvement de 61 du Cygne',
    alt: 'Les deux étoiles de 61 du Cygne photographiées dans leur champ stellaire',
  },
  epsind: {
    url: 'https://esawebb.org/images/weic2421a/',
    credit: 'ESA/Webb, NASA, CSA, STScI, E. Matthews (Max Planck Institute for Astronomy)',
    note: 'Webb montre la planète Epsilon Indi Ab. La lumière de l’étoile est masquée.',
    alt: 'Image infrarouge montrant Epsilon Indi Ab à côté du cercle qui masque son étoile',
  },
  globule: {
    url: 'https://commons.wikimedia.org/wiki/File:SEM_blood_cells.jpg',
    credit: 'Bruce Wetzel et Harry Schaefer, National Cancer Institute', rights: 'publicDomain',
    note: 'Microscopie électronique à balayage',
    alt: 'Globules rouges en forme de disques creusés, au milieu de globules blancs et de plaquettes',
  },
  bacterie: {
    url: 'https://commons.wikimedia.org/wiki/File:E._coli_Bacteria_(7316101966).jpg',
    credit: 'NIAID', rights: 'ccBy2',
    note: 'Microscopie électronique à balayage',
    alt: 'Bactéries Escherichia coli allongées en forme de bâtonnets',
  },
  virus: {
    url: 'https://wwwn.cdc.gov/phil/Details.aspx?pid=23336',
    credit: 'CDC/Cynthia S. Goldsmith and A. Tamin', rights: 'publicDomain',
    note: 'SARS-CoV-2 en microscopie électronique en transmission',
    alt: 'Micrographie montrant des particules de SARS-CoV-2 dont les contours portent de petites projections',
  },
  mercure: {
    url: 'https://science.nasa.gov/resource/colors-of-the-innermost-planet-view-1/',
    credit: 'NASA/Johns Hopkins University Applied Physics Laboratory/Carnegie Institution of Washington', rights: 'nasa',
    note: 'Mosaïque MESSENGER en couleurs rehaussées',
    alt: 'Disque de Mercure montrant des cratères et des régions de couleurs différentes',
  },
  venus: {
    url: 'https://science.nasa.gov/photojournal/venus-from-mariner-10/',
    credit: 'NASA/JPL-Caltech', rights: 'nasa',
    note: 'Vue de Mariner 10',
    alt: 'Vénus enveloppée d’une épaisse couverture nuageuse',
  },
  terre: {
    url: 'https://science.nasa.gov/earth/earth-observatory/the-blue-marble-from-apollo-17-1133/',
    credit: 'NASA Johnson Space Center', rights: 'nasa',
    note: 'La Terre photographiée par Apollo 17',
    alt: 'Disque de la Terre montrant l’Afrique, Madagascar et l’Antarctique sous les nuages',
  },
  mars: {
    url: 'https://science.nasa.gov/photojournal/global-color-views-of-mars/',
    credit: 'NASA/JPL/USGS', rights: 'nasa',
    note: 'Mosaïque de Viking 1 en couleurs rehaussées',
    alt: 'Mars avec sa calotte polaire nord claire, les volcans de Tharsis et le canyon Valles Marineris',
  },
  jupiter: {
    url: 'https://science.nasa.gov/resource/cassini-jupiter-portrait/',
    credit: 'NASA/JPL/Space Science Institute', rights: 'nasa',
    note: 'Mosaïque de Cassini en couleurs naturelles',
    alt: 'Jupiter avec ses bandes nuageuses et la Grande Tache rouge',
  },
  saturne: {
    url: 'https://science.nasa.gov/photojournal/ringworld-waiting/',
    credit: 'NASA/JPL/Space Science Institute', rights: 'nasa',
    note: 'Vue de Cassini en couleurs naturelles',
    alt: 'Saturne et ses anneaux vus par Cassini à l’approche de la planète',
  },
  uranus: {
    url: 'https://esahubble.org/images/heic2113d/',
    credit: 'NASA, ESA, A. Simon (Goddard Space Flight Center), and M.H. Wong (University of California, Berkeley) and the OPAL team',
    note: 'Observation de Hubble en 2021',
    alt: 'Uranus bleu-vert avec une région polaire nord beaucoup plus claire',
  },
  neptune: {
    url: 'https://esahubble.org/images/heic2113e/',
    credit: 'NASA, ESA, A. Simon (Goddard Space Flight Center), and M.H. Wong (University of California, Berkeley) and the OPAL team.',
    note: 'Observation de Hubble en 2021',
    alt: 'Neptune avec une tache sombre dans l’hémisphère nord',
  },
  pleiades: {
    url: 'https://commons.wikimedia.org/wiki/File:The_Pleiades_M45_with_Majestic_Dust_(ann22042ab).jpg',
    credit: 'Mohamed Usama/IAU OAE', alt: 'Étoiles brillantes des Pléiades entourées de voiles de poussière bleue',
  },
  hyades: {
    url: 'https://commons.wikimedia.org/wiki/File:The_Hyades_star_cluster_(noirlab2018e).jpg',
    credit: 'NOIRLab/NSF/AURA/Digitized Sky Survey 2', alt: 'Vue à grand champ des étoiles de l’amas des Hyades dans le Taureau',
  },
  praesepe: {
    url: 'https://commons.wikimedia.org/wiki/File:Praesepe_or_Beehive_Cluster_in_the_constellation_Cancer.jpg',
    credit: 'Pithecanthropus4152', rights: 'ccBySa', alt: 'Les étoiles de l’amas de la Crèche, dispersées dans la constellation du Cancer',
  },
  'hercule-amas': {
    url: 'https://esahubble.org/images/potw1011a/',
    credit: 'ESA/Hubble and NASA', alt: 'Des milliers d’étoiles serrées au cœur de l’amas globulaire d’Hercule',
  },
  'omega-centauri': {
    url: 'https://www.eso.org/public/images/ntt/',
    credit: 'ESO', alt: 'Champ d’étoiles près du centre de l’amas globulaire Oméga du Centaure',
  },
  '47-toucan': {
    url: 'https://www.eso.org/public/images/eso1302a/',
    credit: 'ESO/M.-R. Cioni/VISTA Magellanic Cloud survey.', alt: 'L’amas 47 Toucan et sa concentration d’étoiles vers le centre',
  },
  ceres: {
    url: 'https://science.nasa.gov/photojournal/enhanced-color-view-of-ceres-at-opposition/',
    credit: 'NASA/JPL-Caltech/UCLA/MPS/DLR/IDA', rights: 'nasa',
    note: 'Vue de Dawn en couleurs rehaussées',
    alt: 'Cérès et ses cratères, avec les dépôts clairs du cratère Occator',
  },
  pluton: {
    url: 'https://science.nasa.gov/resource/pluto-in-true-color/',
    credit: 'NASA/Johns Hopkins University Applied Physics Laboratory/Southwest Research Institute', rights: 'nasa',
    alt: 'Disque de Pluton avec sa grande région pâle en forme de cœur, photographié par New Horizons',
  },
  eris: {
    url: 'https://science.nasa.gov/asset/hubble/hubble-view-of-eris-and-dysnomia-unannotated/',
    credit: 'NASA, ESA, and M. Brown (California Institute of Technology)', rights: 'nasa',
    note: 'Hubble ne distingue pas la surface',
    alt: 'Éris apparaît comme un point lumineux, avec sa lune Dysnomie à gauche',
  },
  haumea: {
    url: 'https://commons.wikimedia.org/wiki/File:Haumea_Hubble.png',
    credit: 'Hubble (programme 13873, Darin Ragozzine), traitement Renerpho', rights: 'publicDomain',
    note: 'Hubble ne distingue pas la surface',
    alt: 'Hauméa et ses satellites apparaissent comme des points lumineux sur une image de Hubble',
  },
  makemake: {
    url: 'https://esahubble.org/images/opo1618b/',
    credit: 'NASA, ESA, and A. Parker and M. Buie (Southwest Research Institute)',
    note: 'Hubble ne distingue pas la surface',
    alt: 'Makémaké apparaît comme un point lumineux, accompagné du point plus faible de sa lune',
  },
  'halley-comete': {
    url: 'https://commons.wikimedia.org/wiki/File:Comet_Halley_ARC-1986-AC86-0720-4~orig.jpg',
    credit: 'NASA/Kuiper Airborne Observatory', rights: 'publicDomain',
    alt: 'Photographie de la comète de Halley et de sa queue lors de son passage en 1986',
  },
  'hale-bopp': {
    url: 'https://commons.wikimedia.org/wiki/File:Comet_Hale-Bopp.jpg',
    credit: 'Mkfairdpm', rights: 'ccBySa3', alt: 'La comète Hale-Bopp et sa queue ionique bleue en avril 1997',
  },
  '67p': {
    url: 'https://commons.wikimedia.org/wiki/File:Comet_67P_on_15_June_2015_–_NavCam.jpg',
    credit: 'ESA/Rosetta/NAVCAM', rights: 'esa', alt: 'Portrait du noyau de la comète 67P photographié par Rosetta',
  },
  encke: {
    url: 'https://science.nasa.gov/photojournal/a-tale-of-two-comets-encke/',
    credit: 'NASA/Johns Hopkins University Applied Physics Laboratory/Carnegie Institution of Washington/Southwest Research Institute',
    rights: 'nasa', alt: 'La comète d’Encke et sa queue observées par la sonde MESSENGER',
  },
  'sagittarius-a': {
    url: 'https://www.eso.org/public/images/eso2208-eht-mwa/',
    credit: 'EHT Collaboration', note: 'Image reconstruite à partir d’observations radio',
    alt: 'Anneau lumineux orange de matière autour de l’ombre de Sagittarius A*',
  },
}
