/** Year and discoverer of the planets and small bodies (moons carry their own `discovered`). */
export const discoveries: Readonly<Record<string, string>> = {
  mercure: 'Known since antiquity', venus: 'Known since antiquity', mars: 'Known since antiquity',
  jupiter: 'Known since antiquity', saturne: 'Known since antiquity',
  uranus: '1781 · William Herschel',
  neptune: '1846 · Johann Galle, from Urbain Le Verrier’s prediction',
  ceres: '1801 · Giuseppe Piazzi', pallas: '1802 · Heinrich Olbers', vesta: '1807 · Heinrich Olbers',
  hygie: '1849 · Annibale de Gasparis', psyche: '1852 · Annibale de Gasparis', eros: '1898 · Gustav Witt',
  apophis: '2004 · Roy Tucker, David Tholen and Fabrizio Bernardi', bennu: '1999 · LINEAR survey', ryugu: '1999 · LINEAR survey',
  'halley-comete': 'Observed since at least 240 BC · return predicted by Edmond Halley in 1705',
  'hale-bopp': '1995 · Alan Hale and Thomas Bopp', '67p': '1969 · Klim Churyumov and Svetlana Gerasimenko',
  encke: 'First seen in 1786 by Pierre Méchain · orbit computed by Johann Franz Encke in 1819',
  pluton: '1930 · Clyde Tombaugh', eris: '2005 · Mike Brown, Chad Trujillo and David Rabinowitz',
  haumea: '2004–2005 · teams led by Mike Brown and José Luis Ortiz', makemake: '2005 · Mike Brown, Chad Trujillo and David Rabinowitz',
}
