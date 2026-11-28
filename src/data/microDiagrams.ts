export interface MicroDiagram {
  alt: string
  note: string
  reference?: string
}

const waves = 'https://science.nasa.gov/learn/basics-of-space-flight/chapter6-2/'
const atoms = 'https://openstax.org/books/chemistry-atoms-first-2e/pages/3-4-electronic-structure-of-atoms-electron-configurations'
const nuclei = 'https://home.cern/science/physics/subatomic-particles/'

export const microDiagrams: Readonly<Partial<Record<string, MicroDiagram>>> = {
  adn: {
    note: 'Schéma moléculaire · hors échelle',
    alt: 'Deux brins enroulés en double hélice, reliés par des paires de bases.',
    reference: 'https://www.genome.gov/about-genomics/fact-sheets/Deoxyribonucleic-Acid-Fact-Sheet',
  },
  atome: {
    note: 'Nuage de probabilité · noyau agrandi',
    alt: 'La présence de l’électron dans l’état 1s est plus probable près du noyau. Les points figurent cette probabilité.',
    reference: atoms,
  },
  helium: {
    note: 'Nuage électronique schématique · noyau agrandi',
    alt: 'Nuage de probabilité des deux électrons autour du noyau de l’hélium.',
    reference: atoms,
  },
  'rayon-x': {
    note: 'Schéma d’une onde · hors échelle',
    alt: 'Entre deux crêtes successives de cette onde, la longueur d’onde est de 10 picomètres.',
    reference: waves,
  },
  gamma: {
    note: 'Schéma d’une onde · hors échelle',
    alt: 'Entre deux crêtes successives de cette onde, la longueur d’onde est de 1 picomètre.',
    reference: waves,
  },
  uranium: {
    note: 'Composition du noyau · disposition illustrative',
    alt: 'Le noyau d’uranium 238 compte 92 protons en rose et 146 neutrons en bleu.',
    reference: nuclei,
  },
  noyau: {
    note: 'Composition du noyau · disposition illustrative',
    alt: 'Le noyau de carbone 12 compte six protons en rose et six neutrons en bleu.',
    reference: nuclei,
  },
  proton: {
    note: 'Quarks de valence et interaction forte · hors échelle',
    alt: 'Les deux quarks up et le quark down de valence du proton sont reliés par des traits qui symbolisent l’interaction forte.',
    reference: nuclei,
  },
  quark: {
    note: 'Borne expérimentale · représentation symbolique',
    alt: 'Un point symbolise le quark. Le repère indique une limite supérieure de 4,3 fois dix puissance moins 19 mètre sur son rayon effectif.',
  },
  electron: {
    note: 'Borne dépendante du modèle · représentation symbolique',
    alt: 'Un point symbolise l’électron. Le repère indique une borne supérieure de dix puissance moins 22 mètre sur son rayon.',
  },
  neutrino: {
    note: 'Schéma de diffusion · trajectoires illustratives',
    alt: 'Un neutrino incident interagit avec un électron. Les deux particules poursuivent leur trajectoire dans des directions différentes.',
  },
  unification: {
    note: 'Convergence hypothétique · courbes illustratives',
    alt: 'Trois courbes représentent les interactions forte, faible et électromagnétique. Elles convergent dans ce schéma à haute énergie.',
  },
  corde: {
    note: 'Modèle hypothétique · hors échelle',
    alt: 'Une boucle ondulée illustre un mode de vibration possible d’une corde hypothétique.',
  },
  planck: {
    note: 'Longueur de référence théorique · hors échelle',
    alt: 'Une règle symbolique marque la longueur de Planck, environ 1,62 fois dix puissance moins 35 mètre.',
  },
}
