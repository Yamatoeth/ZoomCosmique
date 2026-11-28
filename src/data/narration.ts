import { DEEP_MICRO_FROM, worlds } from '../core/worlds'
import type { tourStops } from './tour'

export const tourNarration = {
  planck: 'La longueur de Planck est une échelle théorique où la gravité quantique pourrait compter. L’écume à l’écran en est une illustration.',
  corde: 'Cette boucle illustre une corde hypothétique. Aucune n’a été observée. Nous la plaçons ici à quelques longueurs de Planck.',
  unification: 'À cette échelle théorique, certains modèles font converger trois interactions. Les trois couleurs illustrent cette idée.',
  neutrino: 'La taille du neutrino est inconnue. Son rayon équivalent traduit la section efficace de diffusion d’un neutrino de 1 MeV par un électron.',
  electron: 'La mesure de g − 2 permet de fixer une limite supérieure au rayon de l’électron sous certaines hypothèses. Le halo est illustratif.',
  quark: 'Les collisions de HERA donnent une limite supérieure au rayon effectif du quark dans le modèle testé. Le dessin illustre cette limite.',
  proton: 'Voici un proton. Deux quarks up et un quark down constituent ses trois quarks de valence, liés par les gluons.',
  uranium: 'Le noyau d’uranium 238 rassemble 92 protons et 146 neutrons dans un diamètre estimé à quinze femtomètres.',
  'rayon-x': 'Un cycle de cette onde illustre la longueur d’onde d’un rayon X, ici dix picomètres.',
  atome: 'Ce nuage de points représente où l’électron de l’hydrogène a le plus de chances d’être détecté.',
  adn: 'Cette double hélice mesure environ deux nanomètres de large. Déroulé, l’ADN d’une cellule humaine s’étendrait sur près de deux mètres.',
  virus: 'Les pointes à la surface du coronavirus sont des protéines qui l’aident à se fixer à une cellule.',
  globule: 'Ce disque souple transporte l’oxygène et peut se déformer pour traverser des capillaires plus étroits que lui.',
  tardigrade: 'Le tardigrade tient sur une fraction de millimètre. Certains tardigrades survivent à des conditions extrêmes en se desséchant presque entièrement.',
  fourmi: 'À quelques millimètres de long, cette fourmi peut porter plusieurs fois son propre poids.',
  telephone: 'Nous retrouvons une mesure familière avec le téléphone de quinze centimètres que tient le randonneur.',
  humain: 'Près des chaussures du randonneur se trouvait le point de départ de notre plongée. Le voici maintenant à hauteur humaine.',
  trex: 'Ce tyrannosaure reprend les dimensions du spécimen SUE, dont le squelette mesure environ douze mètres de long.',
  diplodocus: 'Du museau jusqu’au bout de la queue, le diplodocus du Carnegie Museum atteint environ vingt-six mètres.',
  baleine: 'La baleine bleue dépasse ici le diplodocus de quelques mètres. Elle avance en battant sa queue de haut en bas.',
  boeing: 'Le Boeing 747 mesure près de soixante et onze mètres du nez à la queue. Sa bosse abrite un deuxième pont.',
  iss: 'La station est rapprochée du sol pour la comparaison. En réalité, elle tourne autour de la Terre à environ quatre cents kilomètres d’altitude.',
  stade: 'Au milieu des tribunes, le terrain de football mesure cent cinq mètres de long.',
  eiffel: 'Le troisième étage de la tour Eiffel atteint 276 mètres. Son antenne porte la hauteur totale à 330 mètres.',
  everest: 'Les 8 849 mètres de l’Everest se mesurent depuis le niveau de la mer.',
  ouragan: 'Autour de l’œil de cet ouragan, la paroi des nuages concentre les vents les plus violents.',
  terre: 'Ici, la Lune et les planètes rocheuses sont rapprochées de la Terre pour comparer leurs diamètres.',
  mars: 'Mars doit sa teinte rouille aux oxydes de fer à sa surface.',
  jupiter: 'Les bandes de Jupiter sont sculptées par des vents. La Grande Tache rouge est un immense tourbillon.',
  soleil: 'Les petites cellules lumineuses à la surface du Soleil trahissent un mouvement de convection, alimenté par la chaleur profonde.',
  'sagittarius-a': 'Près du Soleil, ce cercle donne une idée de la taille de l’horizon de Sagittarius A étoile, le trou noir de notre galaxie.',
  betelgeuse: 'Voici Bételgeuse, à environ 550 années-lumière. Si elle remplaçait le Soleil, sa surface dépasserait l’orbite de Mars.',
  heliosphere: 'Le vent solaire forme l’héliosphère. Voyager 1 en a franchi la limite, appelée héliopause, en 2012. La sphère à l’écran en donne une idée de l’échelle.',
  'proxima-distance': 'Il faut environ quatre ans et trois mois à la lumière de Proxima du Centaure, l’étoile la plus proche du Soleil, pour nous atteindre.',
  voisinage: 'Les milliers de points du voisinage solaire reprennent les positions d’étoiles recensées dans le catalogue HYG.',
  voielactee: 'La Voie lactée s’étend sur environ cent mille années-lumière. Le Soleil se trouve dans le disque, à quelque vingt-six mille années-lumière du centre.',
  'sagittarius-centre': 'Nous retrouvons Sagittarius A étoile à sa vraie place, au cœur de la Voie lactée, loin du Soleil.',
  groupelocal: 'La Voie lactée et Andromède sont les deux plus grandes galaxies du Groupe local, qui réunit aussi de nombreuses galaxies naines.',
  'm87-vierge': 'Voici le trou noir de M87 dans la galaxie du même nom, au cœur de l’amas de la Vierge.',
  laniakea: 'On a délimité Laniakea en suivant les mouvements des galaxies. À cette échelle, elles dessinent de longs filaments autour de grandes régions vides.',
  univers: 'Le fond diffus cosmologique est la plus ancienne lumière que nous puissions observer. Elle s’est libérée environ 380 000 ans après le Big Bang.',
} satisfies Record<(typeof tourStops)[number]['narration'], string>

const transitions = [
  { scale: worlds[2].from, direction: -1, text: 'Nous entrons dans le monde microscopique. Autour de nous, des grains et des cellules prennent toute la place.' },
  { scale: DEEP_MICRO_FROM, direction: -1, text: 'Ici s’arrêtent les tailles mesurées dans cette visite. En poursuivant la plongée, vous verrez des limites, des conventions et des échelles théoriques.' },
  { scale: DEEP_MICRO_FROM, direction: 1, text: 'En remontant, nous retrouvons les dimensions que les expériences permettent de mesurer, comme le diamètre du proton.' },
  { scale: worlds[3].from, direction: 1, text: 'L’atmosphère s’amincit à mesure que l’on s’éloigne. Le ciel s’assombrit et la courbure de la Terre se dessine.' },
  { scale: worlds[4].from, direction: 1, text: 'Le zoom révèle l’espace interstellaire au-delà de l’héliopause. Beaucoup plus loin, les comètes du nuage d’Oort restent liées au Soleil par sa gravité.' },
  { scale: 19.3, direction: 1, text: 'Le voisinage du Soleil devient un petit détail du disque de la Voie lactée, notre galaxie.' },
  { scale: 21.4, direction: 1, text: 'Au-delà de la Voie lactée se dévoilent ses voisines, dont Andromède et les Nuages de Magellan.' },
  { scale: 26.7, direction: 1, text: 'Nous approchons de l’horizon observable, la limite des régions dont la lumière a eu le temps de nous parvenir.' },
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
