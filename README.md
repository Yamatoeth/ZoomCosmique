# Zoom Cosmique

Échelles de **10⁻³⁶ m à 10²⁷·⁵ m**, de la longueur de Planck à l’univers observable.

- **Vers le bas**. Une pièce d’un euro, une fourmi, un grain de sable, un cheveu, un globule rouge, une bactérie, un coronavirus, la double hélice d’ADN, un atome d’hydrogène, un noyau de carbone et un proton. Les repères entourent l’origine entre les chaussures du randonneur. Sous 10⁻¹⁸ m, le monde **Au-delà du mesurable** présente deux limites expérimentales, un rayon équivalent et trois repères théoriques ou hypothétiques. Tous ces repères sont centrés sur l’origine exacte. Le fond de microscope évolue progressivement vers une illustration de l’écume quantique.
- **Vers le haut** : le nuage d'Oort, les étoiles voisines du catalogue HYG, la Voie lactée vue de dessus avec le Soleil à 26 000 al du centre, le Groupe local, puis les galaxies du relevé 2MRS et les grands amas nommés. La toile cosmique lointaine et le fond diffus à 46,5 milliards d’al sont illustrés de façon procédurale. Les orbites des planètes sont dessinées dans le plan horizontal de la scène. L’écliptique réel est incliné d’environ 60° sur le plan galactique.

Un **tardigrade** (≈ 0,4 mm) se tient à côté du grain de sable, dans le monde microscopique.

**Bételgeuse** est à sa vraie place dans Orion, à environ 550 al (distance incertaine, 500 à 700 al). Sa fiche rappelle que, placée au centre du système solaire, elle engloberait l'orbite de Mars. En sortant du voisinage solaire (L ≈ 18 à 20), la caméra se place entre le Soleil et Bételgeuse.

**Sagittarius A\*** apparaît près du Soleil pour comparer leurs tailles (L ≈ 10,4). Son repère réel est au centre de la Voie lactée, à 26 000 al. Le repère de **M87\*** se trouve dans l’amas de la Vierge. Les diamètres utilisent `2r` avec `r = 2GM/c²`, pour un trou noir sans rotation. Le disque, l’anneau de photons et la déviation des étoiles par lentille sont illustratifs. [EHT, Sagittarius A*](https://doi.org/10.3847/2041-8213/ac6674), [EHT, M87*](https://doi.org/10.3847/2041-8213/ab0ec7), [Position de M87, NASA/Hubble](https://science.nasa.gov/asset/hubble/compass-file-and-scale-for-m87/)

**Caméra anti-chevauchement** (`src/core/declutter.ts`) : plusieurs fois par seconde, la caméra teste des angles jusqu'à ±60° autour de l'angle choisi par le visiteur. Elle projette en perspective les repères visibles, mesure leurs recouvrements à l'écran et pénalise les objets qui viendraient boucher l'objectif, puis pivote en douceur vers l'angle le plus dégagé. Quand le visiteur fait tourner la vue à la souris, la recherche se met en pause. En complément, un repère qui passe juste devant l'objectif ou à cheval sur lui s'efface (`GroundLayer.tsx`).

## Atlas : catalogue, recherche et visites

- **Catalogue** (bouton « Catalogue », touche `/` ou `Ctrl+K`) : tous les objets du site, du quark à l’univers, classés par famille, avec une recherche insensible aux accents et tolérante aux fautes de frappe. Des cases permettent de masquer dans la scène les astéroïdes, comètes, planètes naines, nébuleuses et amas.
- **« Y aller »** : les objets repérés dans le catalogue (petits corps, nébuleuses, amas d’étoiles, galaxies du Groupe local et au-delà, Bételgeuse) se visitent par un vol (dézoom, déplacement, zoom). Pendant la visite, la scène est recentrée sur l’objet, ce qui garde toute la précision même à des milliards de kilomètres. « Retour au parcours » ramène à l’échelle de départ. Dézoomer très loin quitte aussi la visite.
- **Système solaire réel** : les orbites des planètes sont des ellipses calculées avec les éléments approchés du JPL (Standish). Les planètes et les petits corps gardent les positions calculées à l’ouverture de la page. Les orbites des planètes sont affichées par défaut. Le Catalogue permet de régler séparément l’affichage des orbites des planètes et des petits corps.
- **Petits corps** (JPL Small-Body Database, `npm run data`) : Cérès, Vesta, Pallas, Hygie, Psyché, Éros, Apophis, Bennu, Ryugu, les comètes de Halley, Hale-Bopp, 67P et Encke, et les planètes naines Pluton, Éris, Hauméa et Makémaké, sur leurs vraies orbites (problème à deux corps, sans perturbations). Les queues de comètes, orientées à l’opposé du Soleil, et les formes des corps sont illustratives.
- **Nébuleuses** (Orion, Tête de cheval, Lyre, Hélice, Crabe, Aigle et ses Piliers, Lagune, Carène) et **amas** (Pléiades, Hyades, Crèche, Hercule, Oméga du Centaure, 47 Toucan) à leur vraie direction, distance et taille. Les rendus en volume sont illustratifs. Pour les Pléiades, les Hyades et la Crèche, les étoiles brillantes sont les vraies (catalogue HYG, sélection par mouvement propre ; profondeur atténuée pour les Pléiades et la Crèche), complétées par des étoiles faibles générées. Les amas globulaires sont générés avec un profil réaliste.

En développement, la console expose `__scale.getState().jumpTo(L)` pour sauter à une échelle.
Au chargement, elle signale les intersections entre les volumes ou les emprises au sol des repères, sur le sol plat et sur le globe. Le randonneur est contrôlé par volumes séparés, avec une emprise par semelle. La main et le téléphone tenus ensemble, l’ISS en vol et les schémas quantiques centrés sont suspendus et n’ont pas d’emprise au sol.

Le rendu ajoute un halo lumineux aux étoiles (bloom), un tone mapping ACES, une vignette et une légère aberration chromatique pendant les zooms rapides. La résolution s’adapte si la fluidité baisse et la vue dérive doucement après quelques secondes d’inactivité. Le réglage système de réduction des animations désactive la dérive, l’aberration et les transitions de l’interface.

Le menu **Son** propose **Muet** (réglage initial), **Ambiance** et **Ambiance + effets**. Cinq ambiances Web Audio se fondent l’une dans l’autre. Un grain presque silencieux accompagne les plus petites échelles, avant les bulles microscopiques, le vent terrestre, le drone stellaire et la réverbération cosmique. Le mode avec effets joue une note pentatonique au passage d’un repère, plus discrète lorsque le zoom accélère. Les sauts au curseur restent sans notes. Un son doux accompagne l’ouverture et la fermeture des fiches.

L’écran d’accueil propose d’explorer librement ou de lancer la **visite guidée**. Elle plonge d’abord jusqu’à la longueur de Planck, puis remonte jusqu’à l’Univers observable en 43 arrêts répartis en sept chapitres. La touche Espace lance ou arrête la visite. Le panneau de progression donne accès à l’arrêt précédent, à la pause et à l’arrêt suivant. La visite cadre les arrêts directement si le système demande moins de mouvement.

La visite sous-titre les 43 arrêts et huit grandes transitions, sans voix off. L’exploration libre affiche de courts sous-titres aux grandes transitions. Ce réglage est désactivable dans le menu **Son**.

Les transitions astronomiques s’appuient sur les références de la NASA sur l’espace interstellaire, notre galaxie et le fond diffus cosmologique. [Mission interstellaire Voyager](https://science.nasa.gov/mission/voyager/interstellar-mission/) · [Nuage d’Oort](https://science.nasa.gov/solar-system/oort-cloud/facts/) · [Voie lactée](https://science.nasa.gov/universe/exoplanets/our-milky-way-galaxy-how-big-is-space/) · [Fond diffus cosmologique](https://science.nasa.gov/universe/glossary/#cosmic-microwave-background-cmb)

Le bandeau nomme le monde affiché. Le curseur vertical colore les sept mondes et permet de rejoindre directement huit repères. Survolez ou touchez un repère pour afficher son nom. Quand le curseur a le focus, utilisez les flèches pour changer d’échelle, Page précédente/suivante pour parcourir deux ordres de grandeur ou Début/Fin pour atteindre les extrêmes. Sous 10⁻¹⁸ m, l’indicateur de hauteur visible compare la hauteur au diamètre du proton et utilise les zeptomètres, les yoctomètres ou la notation scientifique. Un clic sur un objet ou sur son étiquette ouvre sa fiche, avec le bouton **Y aller** si le repère est à une autre échelle. Sur mobile, la fiche s’ouvre dans un tiroir et la scène se recentre au-dessus. Appuyez sur **?** pour les raccourcis et sur **Échap** pour fermer un panneau.

L’exploration s’ouvre auprès d’un randonneur de 1,70 m. Sa main tient un smartphone de 15 cm. Au fil du zoom, un stade avec un terrain de football de 105 × 68 m ajoute une comparaison terrestre. Au-delà de L = 10, la caméra montre les huit planètes sur leurs orbites elliptiques. Dans l’espace, les corps célestes ne s’effacent jamais pour cause de chevauchement : comme la Terre, ils suivent seulement leur taille à l’écran. La vue **Étalonnage** affiche quatre cubes de référence.

## Lancer

Avec Node.js 22.12 ou ultérieur, exécuter `npm ci`, puis `npm run dev` et ouvrir l'adresse affichée. `npm run build` vérifie TypeScript en mode strict et produit la version statique dans `dist/`. `npm run preview` permet de la consulter.

`npm run data` régénère les cartes et les catalogues. FFmpeg (`libwebp`) doit être disponible dans le `PATH`. Les scripts conservent les originaux dans `data-raw/`, écrivent les cartes 4096 × 2048 et 2048 × 1024 dans `public/textures/` et les catalogues dans `public/data/`. Le site charge les ressources en arrière-plan à l’approche de leur échelle et choisit la carte la plus petite sur mobile. Un rendu de repli reste disponible si une ressource manque.

## Crédits et sources

### Au-delà du mesurable

Les valeurs indiquent le statut de chaque repère. Les visuels sont des illustrations procédurales.

| Repère | Valeur et statut | Illustration |
| --- | --- | --- |
| Quark | Rayon effectif < 4,3·10⁻¹⁹ m à 95 % de confiance, dans le modèle de facteur de forme étudié. [ZEUS, HERA](https://arxiv.org/abs/1604.01280) | Point et halo |
| Électron | Rayon < 10⁻²² m, borne déduite de la mesure de g − 2 sous l’hypothèse de structure interne de Dehmelt. [Dehmelt, 1988](https://doi.org/10.1088/0031-8949/1988/T22/016) | Point lumineux et halo de polarisation du vide |
| Neutrino | Rayon équivalent √(σ/π) ≈ 4,78·10⁻²⁵ m, avec σ ≈ 7,17·10⁻⁴⁹ m². Le calcul intègre la section efficace au premier ordre pour un neutrino électronique de 1 MeV diffusé par un électron au repos. [Tomalak et Hill, sections 2.1 et 2.2](https://arxiv.org/abs/1907.03379) | Trace rectiligne |
| Grande unification | Échelle théorique ħc/E ≈ 1,97·10⁻³² m pour E ≈ 10¹⁶ GeV dans certains modèles. [Amaldi et al., 1991](https://doi.org/10.1016/0370-2693(91)91641-8) · [ħc, NIST](https://physics.nist.gov/cgi-bin/cuu/Value?hbcmevf) | Trois couleurs qui convergent |
| Corde | Objet hypothétique. Le repère est placé à 10⁻³⁴ m, soit environ six longueurs de Planck, pour la visite. L’échelle de corde dépend du modèle. [Horowitz et Polchinski, 1997](https://arxiv.org/abs/hep-th/9707170) | Boucle vibrante |
| Longueur de Planck | Échelle théorique √(ħG/c³) = 1,616255(18)·10⁻³⁵ m. La borne à L = −36 laisse de la marge au zoom. [CODATA 2022, NIST](https://physics.nist.gov/cuu/pdf/JPCRD2022CODATA.pdf#page=45) | Fond d’écume quantique spéculative |

### Autres références

- **Terre, jour.** Blue Marble Next Generation, juillet 2004, NASA Earth Observatory et Reto Stöckli. [Carte source](https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-map/)
- **Terre, nuit.** Black Marble 2016, NASA Earth Observatory, données Suomi NPP VIIRS traitées par l’équipe de Miguel Román. [Carte source](https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/)
- **Terre, nuages.** Blue Marble Clouds, NASA Goddard et Reto Stöckli. Le composite est animé par une lente dérive illustrative. [Copie de la carte hébergée par Penn State](https://phys23p.sl.psu.edu/phys_anim/astro/parallax/cloud_combined_2048.jpg)
- **Lune.** CGI Moon Kit, NASA Scientific Visualization Studio et Ernie Wright, données de la caméra LROC et de l’altimètre LOLA. L’élévation est utilisée pour moduler légèrement l’éclairage. [Cartes sources](https://svs.gsfc.nasa.gov/4720/)
- **Mars.** Mosaïque Viking MDIM 2.1 en couleurs, NASA/JPL/USGS, domaine public. [Fiche USGS](https://astrogeology.usgs.gov/search/map/mars_viking_colorized_global_mosaic_232m), [copie à 2,5 km/pixel](https://www.planetary.org/space-images/color-map-of-mars-viking-mdim-2-1)
- **Jupiter.** Mosaïque cylindrique Cassini PIA07782, NASA/JPL/Space Science Institute. [Carte source](https://science.nasa.gov/photojournal/cassinis-best-maps-of-jupiter-cylindrical-map/), [conditions de réutilisation du JPL](https://www.jpl.nasa.gov/jpl-image-use-policy/)
- **Étoiles.** HYG 4.1 de David Nash / Astronomy Nexus, compilation d’Hipparcos, Yale et Gliese. Les fichiers dérivés `etoiles-voisines.bin` (2 954 entrées dans un rayon de 80 al), `etoiles-noms.json` et `ciel-hyg.bin` (8 834 entrées hors Soleil, magnitude apparente < 6,5) sont sous CC BY-SA 4.0. Les directions sont converties du repère équatorial J2000 vers le repère galactique. La couleur du point est une estimation à partir de B−V et sa taille dépend de la magnitude. [Catalogue HYG 4.1](https://github.com/astronexus/HYG-Database/tree/3bf37f4b2d5460e1278286320d1d62fab9b493c1/hyg/CURRENT), [licence](https://creativecommons.org/licenses/by-sa/4.0/), [Ballesteros, 2012](https://arxiv.org/abs/1201.1809)
- **Galaxies.** 2MASS Redshift Survey (2MRS), Huchra et al. (2012), table 3 distribuée par NASA HEASARC sous les conditions du domaine public américain. La table figure également dans VizieR sous J/ApJS/199/26. `galaxies-2mrs.bin` contient 43 415 positions tirées des directions observées et de la distance estimée `d = cz / H₀`, avec `H₀ = 70 km/s/Mpc`. Les vitesses sous 500 km/s sont exclues, car le mouvement propre des galaxies peut alors dominer l’expansion. La magnitude infrarouge Kₛ pilote l’affichage. Le relevé conserve la zone d’évitement au voisinage du plan de la Voie lactée et couvre principalement le premier milliard d’années-lumière. [Article](https://doi.org/10.1088/0067-0049/199/2/26), [VizieR](https://cdsarc.cds.unistra.fr/viz-bin/cat/J/ApJS/199/26), [NASA HEASARC](https://heasarc.gsfc.nasa.gov/W3Browse/galaxy-catalog/twomassrsc.html), [conditions de réutilisation](https://catalog.data.gov/dataset/2mass-redshift-survey-2mrs-catalog)
- **Voisinage du Soleil.** `ephemerides.json` utilise les données publiques NASA/JPL Horizons. Le vecteur héliocentrique de Voyager 1 au 28 novembre 2026 à 0 h UTC est prolongé à vitesse constante. Sedna est tracée d’après ses éléments barycentriques à la même date, avec un aphélie de 936,7 UA. Le repère du Soleil sert aussi d’origine à cette ellipse, à la résolution de la vue. La sphère de l’héliopause et la brume du nuage interstellaire local sont des illustrations dont la taille est indicative. [JPL Horizons](https://ssd.jpl.nasa.gov/horizons/), [NASA Voyager](https://science.nasa.gov/mission/voyager/interstellar-mission/), [Redfield et Linsky](https://sethredfield.wescreates.wesleyan.edu/papers/redfield08a.pdf)
- **Échelles atomiques.** 60 000 points échantillonnent la distribution radiale `4r² exp(−2r)` de l’état 1s de l’hydrogène, avec `r` en rayons de Bohr et des directions isotropes. Les nucléons et le nuage d’hélium sont schématiques. Les rayons X et gamma ont des longueurs d’onde d’exemple et une animation ralentie. [Hydrogène, OpenStax](https://openstax.org/books/university-physics-volume-3/pages/8-1-the-hydrogen-atom), [noyaux, OpenStax](https://openstax.org/books/college-physics/pages/31-3-substructure-of-the-nucleus), [rayon d’hélium, CERN](https://indico.cern.ch/event/90787/sessions/113903/attachments/1093427/1559939/Helium_properties.pdf)
- **Terrain du grand stade.** Modèle procédural de 105 × 68 m dont les marquages et les buts suivent le tracé de la loi 1. Les traits et poteaux sont épaissis pour rester lisibles. Le stade et la ville sont des modèles génériques. [Loi 1, IFAB](https://www.theifab.com/laws/latest/the-field-of-play/)
- **Tour Eiffel et 747-400.** Le modèle de la tour mesure 330 m, avec des plateformes à 57, 116 et 276 m. Le 747 mesure 70,7 m du nez à la queue et porte une livrée blanche générique. [Tour Eiffel](https://www.toureiffel.paris/fr/le-monument/chiffres-cle), [Boeing](https://www.boeing.com/content/dam/boeing/boeingdotcom/commercial/airports/faqs/arcandapproachspeeds.pdf)
- **Dinosaures.** Les reconstructions procédurales mesurent environ 12,3 m pour le tyrannosaure SUE et 26 m pour le diplodocus du Carnegie Museum. Leurs couleurs sont illustratives. [Field Museum](https://www.fieldmuseum.org/blog/how-well-do-you-know-sue), [Taylor et al., 2025](https://www.miketaylor.org.uk/dino/pubs/taylor-et-al-2025/TaylorEtAl2025--history-and-composition-of-the-Carnegie-Diplodocus.pdf)

Les cartes NASA de la Terre et de la Lune relèvent du domaine public selon les conditions de réutilisation de l’agence. La surface de départ pointe vers les Alpes françaises (45,9° N, 6,9° E). Le paysage, les surfaces planétaires restantes, la Voie lactée diffuse et la toile cosmique sont procéduraux. [Conditions de réutilisation de la NASA](https://www.nasa.gov/nasa-brand-center/images-and-media/)

## Explorer

Utiliser la molette, le pincement ou les touches ↑ / ↓ pour zoomer. Les touches + / − (tiret) fonctionnent également. Glisser à la souris ou à un doigt pour tourner. Le nombre en bas à gauche indique la hauteur visible en mètres dans le plan de cadrage.

- **Exploration** — Reculer jusqu'à L ≈ 0,74 pour la girafe, 1,85 pour le 747, 2,52 pour la Tour Eiffel, 3,95 pour l'Everest et 5,70 pour l'ouragan. Faire glisser la vue à chacun de ces arrêts. Les étiquettes indiquent le nom et la dimension de comparaison. À L = 7, le point focal atteint le centre de la Terre.
- **Planètes rocheuses** — Entre L = 6,3 et 7,5, la Terre, la Lune, Mercure, Mars et Vénus forment un arc de comparaison à hauteur commune. La vue reste surélevée pendant la rotation pour séparer les silhouettes. Leurs orbites apparaissent plus loin dans le zoom.
- **Étalonnage** — Ouvrir `/?vue=etalonnage` directement. Examiner L = 0, 3, 6 et 9, puis faire pivoter la vue. Le cube correspondant doit tenir en entier dans le cadre. Ses axes restent fixes dans le monde et son centre suit une spirale dans le repère de vue.

## Système d'échelle

Le store Zustand sépare la consigne `targetL` de la valeur affichée `L`, entre −36 et 27,5. À chaque image, un amortissement exponentiel de coefficient 2,8 rapproche `L` de la consigne. Le point focal atteint l’origine exacte sous L = −1,7 et glisse vers le centre de la Terre entre L = 5,5 et 7. Le contrôleur translate ensemble la caméra et le point visé pour cadrer les repères. Le champ vertical est de 50° et la distance optique du plan de cadrage vaut `0,5 / tan(25°)`.

Les données conservent les coordonnées monde et les tailles en mètres. Le hook `useScaledTransform` soustrait le point focal en double précision, puis divise position relative et taille par `10 ** L`. La géométrie reste unitaire. Le tampon de profondeur logarithmique couvre de 0,001 à 10 000 unités de scène.

Les repères terrestres occupent des positions métriques fixes sur une spirale d’angle 137,5°. Le stade et la ville ont leurs propres angles. L’ISS flotte à environ 180 m dans la scène de comparaison, pour une altitude réelle d’environ 400 km. La main et le smartphone sont ancrés à la pose du randonneur. Pendant la transition du disque au globe, les repères au sol épousent la courbure terrestre. Les étiquettes sont projetées à partir des volumes 3D et les mesures les plus proches de l’échelle courante ont la priorité.

Un cube apparaît lorsque `log10(taille)` est compris entre `L − 3` et `L + 2`. Son opacité varie sur une demi-décade à chaque bord. À partir de L = 12, les quatre cubes sont masqués et la mire reste visible.

## Ajouter un étalon

Pour un cube d'étalonnage, ajouter une entrée à `cubes` dans `src/data/objects.ts` avec un identifiant, le côté en mètres et une couleur.

Pour un repère terrestre, ajouter sa fiche à `objects` et son type à `VisualKind` dans le même fichier. Enregistrer son constructeur de groupe Three.js dans `src/scene/ground/catalogue.ts`. L'axe de mesure par défaut est la hauteur Y. Inscrire le type dans `horizontal` pour mesurer la longueur ou l'envergure X. La normalisation, le placement, le fondu et l'étiquette suivent automatiquement.
