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
    note: "Molecular diagram · not to scale",
    alt: "Two strands coil into a double helix, joined by base pairs.",
    reference: 'https://www.genome.gov/about-genomics/fact-sheets/Deoxyribonucleic-Acid-Fact-Sheet',
  },
  atome: {
    note: "Probability cloud · enlarged nucleus",
    alt: "The electron in the 1s state is more likely to be detected near the nucleus. Dots show this probability.",
    reference: atoms,
  },
  helium: {
    note: "Schematic electron cloud · enlarged nucleus",
    alt: "Probability cloud of the two electrons around a helium nucleus.",
    reference: atoms,
  },
  'rayon-x': {
    note: "Wave diagram · not to scale",
    alt: "The distance between successive peaks in this wave is 10 picometers.",
    reference: waves,
  },
  gamma: {
    note: "Wave diagram · not to scale",
    alt: "The distance between successive peaks in this wave is 1 picometer.",
    reference: waves,
  },
  uranium: {
    note: "Nuclear composition · illustrative layout",
    alt: "The uranium-238 nucleus contains 92 pink protons and 146 blue neutrons.",
    reference: nuclei,
  },
  noyau: {
    note: "Nuclear composition · illustrative layout",
    alt: "The carbon-12 nucleus contains six pink protons and six blue neutrons.",
    reference: nuclei,
  },
  proton: {
    note: "Valence quarks and the strong interaction · not to scale",
    alt: "Two up quarks and one down valence quark in a proton, with lines representing the strong interaction.",
    reference: nuclei,
  },
  quark: {
    note: "Experimental upper bound · symbolic view",
    alt: "A dot stands for a quark. The marker shows an upper bound of 4.3 × 10⁻¹⁹ meters for its effective radius.",
  },
  electron: {
    note: "Model-dependent upper bound · symbolic view",
    alt: "A dot stands for the electron. The marker shows an upper bound of 10⁻²² meters for its radius.",
  },
  neutrino: {
    note: "Scattering diagram · illustrative paths",
    alt: "An incoming neutrino interacts with an electron. The particles then travel in different directions.",
  },
  unification: {
    note: "Hypothetical convergence · illustrative curves",
    alt: "Three curves show the strong, weak, and electromagnetic interactions converging at high energy.",
  },
  corde: {
    note: "Hypothetical model · not to scale",
    alt: "A wavy loop illustrates a possible vibration mode of a hypothetical string.",
  },
  planck: {
    note: "Theoretical reference length · not to scale",
    alt: "A symbolic ruler marks the Planck length, about 1.62 × 10⁻³⁵ meters.",
  },
}
