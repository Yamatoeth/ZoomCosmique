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
  measure?: { label: string; badge: 'Limite' | 'Illustration' | 'Théorique' | 'Hypothétique'; prefix?: string }
} & ({ layer: 'ground'; visual: GroundKind } | { layer: 'space'; visual: SpaceKind }
  | { layer: 'micro'; visual: MicroKind } | { layer: 'cosmic'; visual: CosmicKind })

const hbarCGeVMeters = 1.973269804e-16
// Total cross section at tree level for νₑ + e⁻ at 1 MeV, in m².
const neutrinoCrossSection = 7.17e-49
const planckLength = 1.616255e-35

export const deepMicroObjects = [
  { id: 'planck', name: 'Longueur de Planck', sizeMeters: planckLength, layer: 'micro', visual: 'planck',
    measure: { label: 'Échelle théorique', badge: 'Théorique' },
    fact: 'CODATA 2022 donne 1,616255(18)·10⁻³⁵ m pour √(ħG/c³). À cette échelle, les effets quantiques de la gravité pourraient devenir importants et la notion classique de distance pourrait perdre son sens. L’écume à l’écran est une illustration spéculative.',
    source: { title: 'Longueur de Planck, CODATA 2022 · NIST', url: 'https://physics.nist.gov/cuu/pdf/JPCRD2022CODATA.pdf#page=45' } },
  { id: 'corde', name: 'Corde (hypothétique)', sizeMeters: 1e-34, layer: 'micro', visual: 'string',
    measure: { label: 'Repère illustratif', badge: 'Hypothétique', prefix: '≈ ' },
    fact: 'Dans la théorie des cordes, des modes de vibration correspondraient à différentes particules. Aucune corde n’a été observée. Son échelle dépend du modèle et du couplage. La boucle vibrante est une illustration placée à quelques longueurs de Planck pour la visite.',
    source: { title: 'Horowitz et Polchinski, 1997', url: 'https://arxiv.org/abs/hep-th/9707170' } },
  { id: 'unification', name: 'Échelle de grande unification (théorique)', sizeMeters: hbarCGeVMeters / 1e16, layer: 'micro', visual: 'unification',
    measure: { label: 'Échelle théorique', badge: 'Théorique', prefix: '≈ ' },
    fact: 'Certains modèles font converger les interactions forte, faible et électromagnétique vers une énergie de l’ordre de 10¹⁶ GeV. La longueur associée ħc/E vaut ici environ 2·10⁻³² m. Les trois couleurs illustrent cette convergence hypothétique.',
    source: { title: 'Amaldi, de Boer et Fürstenau, 1991', url: 'https://doi.org/10.1016/0370-2693(91)91641-8' } },
  { id: 'neutrino', name: 'Neutrino (rayon équivalent)', sizeMeters: Math.sqrt(neutrinoCrossSection / Math.PI), layer: 'micro', visual: 'neutrino',
    measure: { label: 'Rayon équivalent (section efficace, 1 MeV)', badge: 'Illustration', prefix: '≈ ' },
    fact: 'Pour un neutrino électronique de 1 MeV diffusé par un électron au repos, le calcul au premier ordre donne σ ≈ 7,17·10⁻⁴⁹ m². Le rayon √(σ/π) est celui d’un disque de même aire. La taille du neutrino reste inconnue. Des milliards de neutrinos traversent notre corps chaque seconde et presque aucun n’interagit. La trace est illustrative.',
    source: { title: 'Tomalak et Hill, 2020 · sections 2.1 et 2.2', url: 'https://arxiv.org/abs/1907.03379' } },
  { id: 'electron', name: 'Électron (limite supérieure)', sizeMeters: 1e-22, layer: 'micro', visual: 'electron',
    measure: { label: 'Limite supérieure (rayon)', badge: 'Limite', prefix: '< ' },
    fact: 'Le Modèle standard décrit l’électron comme ponctuel. Dehmelt a déduit cette borne de la comparaison entre la mesure de g − 2 et la théorie, sous une hypothèse de structure interne. Le halo est une illustration de la polarisation du vide.',
    source: { title: 'Dehmelt, Physica Scripta, 1988', url: 'https://doi.org/10.1088/0031-8949/1988/T22/016' } },
  { id: 'quark', name: 'Quark (limite supérieure)', sizeMeters: 4.3e-19, layer: 'micro', visual: 'quark',
    measure: { label: 'Limite supérieure (rayon effectif)', badge: 'Limite', prefix: '< ' },
    fact: 'Les données de HERA bornent le rayon effectif du quark sous 4,3·10⁻¹⁹ m à 95 % de confiance dans le modèle de facteur de forme étudié. Aucune taille n’a été mesurée. Le halo et le point sont illustratifs.',
    source: { title: 'Collaboration ZEUS, HERA, 2016', url: 'https://arxiv.org/abs/1604.01280' } },
] as const satisfies readonly ScaleObject[]

// Characteristic dimensions: standing height, body length, span or map width.
export const objects: readonly ScaleObject[] = [
  // Microscopic world, laid out at the hiker's feet.
  ...deepMicroObjects,
  { id: 'proton', name: 'Proton', sizeMeters: 1.68e-15, layer: 'micro', visual: 'proton', fact: 'Il est formé de trois quarks, deux quarks up et un quark down, liés entre eux par des gluons.' },
  { id: 'noyau', name: 'Noyau de carbone', sizeMeters: 5.5e-15, layer: 'micro', visual: 'nucleus', fact: 'Six protons et six neutrons y sont liés par l’interaction forte, la plus intense des forces connues.' },
  { id: 'uranium', name: 'Noyau d’uranium 238', sizeMeters: 1.5e-14, layer: 'micro', visual: 'uranium', fact: 'L’uranium 238 compte 92 protons et 146 neutrons. Le diamètre de 15 fm est une estimation. Les billes représentent les nucléons.' },
  { id: 'gamma', name: 'Rayon gamma', sizeMeters: 1e-12, layer: 'micro', visual: 'gamma', fact: 'Une longueur d’onde de 1 pm correspond à un photon d’environ 1,24 MeV. L’oscillation est ralentie pour être visible.' },
  { id: 'rayon-x', name: 'Rayon X', sizeMeters: 1e-11, layer: 'micro', visual: 'xray', fact: 'Un rayon X de longueur d’onde 10 pm transporte environ 124 keV par photon. Un cycle de l’onde représente cette longueur.' },
  { id: 'helium', name: 'Atome d’hélium', sizeMeters: 6.2e-11, layer: 'micro', visual: 'helium', fact: 'L’hélium neutre possède deux électrons. Ses 62 pm correspondent à deux fois un rayon atomique usuel de 31 pm, estimé par calcul.' },
  { id: 'atome', name: 'Atome d’hydrogène', sizeMeters: 1.06e-10, layer: 'micro', visual: 'atom', fact: 'Les points échantillonnent la probabilité de présence de l’électron dans l’état 1s. La mesure vaut deux rayons de Bohr. Le petit repère indique le noyau, environ 60 000 fois plus petit.' },
  { id: 'adn', name: 'Double hélice d’ADN', sizeMeters: 2e-9, layer: 'micro', visual: 'dna', fact: 'Déroulé, l’ADN d’une seule cellule humaine mesurerait environ deux mètres de long.' },
  { id: 'virus', name: 'Coronavirus', sizeMeters: 1.2e-7, layer: 'micro', visual: 'virus', fact: 'Les spicules qui hérissent sa surface lui servent à s’accrocher aux cellules qu’il infecte.' },
  { id: 'bacterie', name: 'Bactérie E. coli', sizeMeters: 2e-6, layer: 'micro', visual: 'bacterium', fact: 'Elle se propulse en faisant tourner ses flagelles comme de petites hélices.' },
  { id: 'globule', name: 'Globule rouge', sizeMeters: 7.5e-6, layer: 'micro', visual: 'redcell', fact: 'Dépourvu de noyau, il se plie pour se faufiler dans des capillaires plus étroits que lui.' },
  { id: 'cheveu', name: 'Épaisseur d’un cheveu', sizeMeters: 7e-5, layer: 'micro', visual: 'hair', fact: 'Selon les personnes, un cheveu mesure de 20 à 180 micromètres d’épaisseur.' },
  { id: 'tardigrade', name: 'Tardigrade', sizeMeters: 4e-4, layer: 'micro', visual: 'tardigrade', fact: 'Ce minuscule animal à huit pattes survit au vide spatial, au froid extrême et à de fortes radiations en se desséchant presque entièrement : c’est la cryptobiose. Des tardigrades ont été exposés au vide spatial en 2007, et certains ont survécu.' },
  { id: 'sable', name: 'Grain de sable', sizeMeters: 5e-4, layer: 'micro', visual: 'sand', fact: 'Un grain de sable mesure entre 0,06 et 2 mm ; la plupart sont faits de quartz.' },
  { id: 'fourmi', name: 'Fourmi', sizeMeters: 4e-3, layer: 'micro', visual: 'ant', fact: 'Elle peut porter plusieurs fois son propre poids : à cette taille, la force musculaire l’emporte largement sur la masse.' },
  { id: 'piece', name: 'Pièce d’un euro', sizeMeters: 2.325e-2, layer: 'micro', visual: 'coin', fact: 'Elle mesure 23,25 mm de diamètre ; la pièce de deux euros, 25,75 mm.' },
  { id: 'telephone', name: 'Smartphone', sizeMeters: PHONE_LENGTH, layer: 'ground', visual: 'phone', fact: 'Le randonneur tient un téléphone de 15 cm de haut. La mesure va d’un bord à l’autre du boîtier.' },
  { id: 'main', name: 'Main humaine', sizeMeters: HAND_LENGTH, layer: 'ground', visual: 'hand', fact: 'Ces 19 cm se mesurent du pli du poignet au bout du majeur en extension. La main du randonneur est repliée autour du téléphone.' },
  { id: 'humain', name: 'Humain', sizeMeters: 1.7, layer: 'ground', visual: 'human', fact: 'Un seul pas suffit déjà à parcourir une fraction appréciable de cette hauteur.' },
  { id: 'girafe', name: 'Girafe', sizeMeters: 5.5, layer: 'ground', visual: 'giraffe', fact: 'Son long cou repose sur sept vertèbres cervicales, comme le nôtre.' },
  { id: 'trex', name: 'Tyrannosaurus rex', sizeMeters: 12.3, layer: 'ground', visual: 'trex', fact: 'Le spécimen SUE mesure environ 12,3 m de long. Sue Hendrickson l’a découvert en 1990 dans le Dakota du Sud.', source: { title: 'Le spécimen SUE, Field Museum', url: 'https://www.fieldmuseum.org/blog/how-well-do-you-know-sue' } },
  { id: 'diplodocus', name: 'Diplodocus', sizeMeters: 26, layer: 'ground', visual: 'diplodocus', fact: 'Le squelette qui a servi à décrire Diplodocus carnegii mesure environ 26 m dans son montage actuel au Carnegie Museum.', source: { title: 'Taylor et al., Annals of Carnegie Museum, 2025', url: 'https://www.miketaylor.org.uk/dino/pubs/taylor-et-al-2025/TaylorEtAl2025--history-and-composition-of-the-Carnegie-Diplodocus.pdf' } },
  { id: 'baleine', name: 'Baleine bleue', sizeMeters: 30, layer: 'ground', visual: 'whale', fact: 'Sa queue bat de haut en bas pour propulser son corps dans l’eau.' },
  { id: 'boeing', name: 'Boeing 747', sizeMeters: 70.7, layer: 'ground', visual: 'plane', fact: 'Le 747-400 mesure 70,7 m de long. La bosse à l’avant du fuselage abrite le pont supérieur et quatre réacteurs sont suspendus sous les ailes.', source: { title: 'Dimensions du 747-400, Boeing', url: 'https://www.boeing.com/content/dam/boeing/boeingdotcom/commercial/airports/faqs/arcandapproachspeeds.pdf' } },
  { id: 'sequoia', name: 'Séquoia géant', sizeMeters: 84, layer: 'ground', visual: 'sequoia', fact: 'Son écorce épaisse protège les tissus vivants du tronc contre la chaleur.' },
  { id: 'iss', name: 'Station spatiale internationale', sizeMeters: 109, layer: 'ground', visual: 'station', fact: 'Dans cette comparaison, la station flotte à environ 180 m du sol. En réalité, elle orbite à environ 400 km d’altitude et ses panneaux solaires suivent le Soleil.' },
  { id: 'stade', name: 'Grand stade', sizeMeters: 270, layer: 'ground', visual: 'stadium', fact: 'Ce stade générique mesure 270 m sur son grand axe. Ses tribunes entourent un terrain de football de 105 × 68 m, dont les buts mesurent 7,32 m entre les poteaux.' },
  { id: 'eiffel', name: 'Tour Eiffel', sizeMeters: 330, layer: 'ground', visual: 'eiffel', fact: 'Ses trois plateformes culminent à 57, 116 et 276 m. L’antenne porte la hauteur totale à 330 m.', source: { title: 'Chiffres clés de la Tour Eiffel', url: 'https://www.toureiffel.paris/fr/le-monument/chiffres-cle' } },
  { id: 'burj', name: 'Burj Khalifa', sizeMeters: 828, layer: 'ground', visual: 'burj', fact: 'Ses ailes se retirent par paliers à mesure que la tour s’élève.' },
  { id: 'everest', name: 'Mont Everest', sizeMeters: 8849, layer: 'ground', visual: 'everest', fact: 'La hauteur indiquée se mesure depuis le niveau moyen de la mer.' },
  { id: 'ouragan', name: 'Ouragan', sizeMeters: 500000, layer: 'ground', visual: 'hurricane', fact: 'Le mur de nuages qui entoure l’œil concentre des vents particulièrement violents.' },
  { id: 'halley', name: 'Noyau de Halley', sizeMeters: 11000, layer: 'space', visual: 'halley', fact: 'La chevelure de la comète se forme quand la glace de son noyau libère du gaz et de la poussière.' },
  { id: 'lune', name: 'Lune', sizeMeters: 3474000, layer: 'space', visual: 'lune', fact: 'Les plaines sombres sont d’anciennes coulées de lave. La sonde LRO a cartographié la couleur et le relief de la Lune.' },
  { id: 'mercure', name: 'Mercure', sizeMeters: 4879000, layer: 'space', visual: 'mercure', fact: 'Son sol conserve la trace des impacts dans une multitude de cratères.' },
  { id: 'mars', name: 'Mars', sizeMeters: 6779000, layer: 'space', visual: 'mars', fact: 'Le fer oxydé donne à Mars sa couleur rouille. Les orbiteurs Viking ont photographié la surface à partir de 1976.' },
  { id: 'venus', name: 'Vénus', sizeMeters: 12104000, layer: 'space', visual: 'venus', fact: 'Une épaisse couverture de nuages masque presque toute sa surface à la lumière visible.' },
  { id: 'terre', name: 'Terre', sizeMeters: 12742000, layer: 'space', visual: 'terre', fact: 'Black Marble révèle les lumières des villes sur la face nocturne. La Lune et les planètes voisines sont placées en arc pour comparer leurs diamètres à celui de la Terre.' },
  { id: 'neptune', name: 'Neptune', sizeMeters: 49244000, layer: 'space', visual: 'neptune', fact: 'Le méthane de son atmosphère absorbe une partie de la lumière rouge.' },
  { id: 'uranus', name: 'Uranus', sizeMeters: 50724000, layer: 'space', visual: 'uranus', fact: 'Son axe de rotation est si incliné qu’elle semble rouler autour du Soleil.' },
  { id: 'saturne', name: 'Saturne', sizeMeters: 116460000, layer: 'space', visual: 'saturne', fact: 'Ses anneaux sont formés d’innombrables fragments de glace qui tournent chacun autour de la planète.' },
  { id: 'jupiter', name: 'Jupiter', sizeMeters: 139820000, layer: 'space', visual: 'jupiter', fact: 'La Grande Tache rouge est un immense tourbillon. La mosaïque Cassini montre les bandes nuageuses observées lors du survol de décembre 2000.' },
  { id: 'soleil', name: 'Soleil', sizeMeters: 1392700000, layer: 'space', visual: 'soleil', fact: 'La granulation visible à sa surface dessine le sommet de cellules de convection.' },
  { ...sagittarius, layer: 'space', visual: 'sagittarius-a' },
  { id: 'betelgeuse', name: 'Bételgeuse', sizeMeters: 1.06e12, layer: 'space', visual: 'betelgeuse', fact: 'Cette supergéante rouge d’Orion est si grande que, placée au centre du système solaire, sa surface dépasserait l’orbite de Mars. Elle brille en réalité à environ 550 années-lumière de nous.' },
  { ...m87, layer: 'cosmic', visual: 'm87' },
  // Cosmic structures, drawn by the cosmic layer at their real positions.
  { id: 'heliosphere', name: 'Héliosphère', sizeMeters: 2 * HELIOPAUSE, layer: 'cosmic', visual: 'heliosphere',
    measure: { label: 'Diamètre du modèle', badge: 'Illustration', prefix: '≈ ' },
    fact: 'L’héliosphère est la région formée par le vent solaire dans le milieu interstellaire. Sa limite s’appelle l’héliopause. Voyager 1 l’a franchie à 121,6 UA du Soleil en 2012 et Voyager 2 à environ 119 UA en 2018, dans une autre direction. La scène utilise une sphère de 120 UA de rayon. La forme réelle reste mal connue et la distance à l’héliopause varie selon la direction et l’activité solaire.',
    source: { title: 'Mesures de Voyager · Nature Astronomy', url: 'https://www.nature.com/articles/s41550-019-0920-y' } },
  { id: 'voyager-1', name: 'Voyager 1', sizeMeters: VOYAGER_REFERENCE_DISTANCE, layer: 'cosmic', visual: 'voyager',
    fact: 'La sonde a franchi l’héliopause en 2012. Le repère utilise sa position et sa vitesse héliocentriques au 28 novembre 2026, prolongées à vitesse constante jusqu’à la date de visite.', source: horizonsSource },
  { id: 'sedna', name: 'Orbite de Sedna', sizeMeters: SEDNA_APHELION, layer: 'cosmic', visual: 'sedna',
    fact: 'Sedna suit une orbite très allongée. Ses éléments barycentriques au 28 novembre 2026 donnent environ 76 UA au périhélie et 937 UA à l’aphélie.', source: horizonsSource },
  { id: 'proxima-distance', name: 'Soleil–Proxima du Centaure', sizeMeters: PROXIMA_DISTANCE, layer: 'cosmic', visual: 'proxima-distance',
    fact: 'Proxima du Centaure est l’étoile la plus proche du Soleil. Sa lumière met environ 4,24 ans à nous parvenir.' },
  { id: 'nuage-local', name: 'Nuage interstellaire local', sizeMeters: 2 * LOCAL_CLOUD_RADIUS, layer: 'cosmic', visual: 'local-cloud',
    fact: 'Le Soleil traverse une région ténue de gaz interstellaire. La brume illustre un ordre de grandeur d’une trentaine d’années-lumière. Sa forme et sa densité sont schématiques.',
    source: { title: 'Redfield et Linsky, 2008', url: 'https://sethredfield.wescreates.wesleyan.edu/papers/redfield08a.pdf' } },
  { id: 'oort', name: 'Nuage d’Oort', sizeMeters: 3e16, layer: 'cosmic', visual: 'oort', fact: 'Ce réservoir de noyaux glacés, d’où viennent les comètes à longue période, s’étendrait jusqu’à plus d’une année-lumière du Soleil.' },
  { id: 'voisinage', name: 'Étoiles voisines', sizeMeters: 3.8e17, layer: 'cosmic', visual: 'neighbours', fact: 'Le catalogue HYG recense près de 3 000 étoiles affichées ici jusqu’à 80 années-lumière. Les plus faibles, souvent des naines rouges, sont difficiles à recenser.' },
  { id: 'voielactee', name: 'Voie lactée', sizeMeters: 9.5e20, layer: 'cosmic', visual: 'milkyway', fact: 'Le Soleil se trouve à environ 26 000 années-lumière du centre de la Galaxie, qu’il contourne en quelque 230 millions d’années.' },
  { id: 'groupelocal', name: 'Groupe local', sizeMeters: 9.5e22, layer: 'cosmic', visual: 'localgroup', fact: 'La Voie lactée et Andromède en sont les deux géantes ; elles se rapprochent et devraient fusionner dans quelques milliards d’années.' },
  { id: 'laniakea', name: 'Superamas Laniakea', sizeMeters: 4.9e24, layer: 'cosmic', visual: 'laniakea', fact: 'Ce superamas a été délimité d’après le mouvement des galaxies. La bande clairsemée du relevé 2MRS suit la Voie lactée : sa poussière et ses étoiles masquent des galaxies de fond. C’est la zone d’évitement.' },
  { id: 'univers', name: 'Univers observable', sizeMeters: 8.8e26, layer: 'cosmic', visual: 'universe', fact: 'Le fond diffus cosmologique a été émis 380 000 ans après le Big Bang. À cette échelle, la toile et le fond diffus sont des représentations procédurales.' },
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
