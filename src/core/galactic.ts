/** Equatorial J2000 Cartesian vector, rotated to the scene’s galactic frame. */
export function equatorialToScene(x: number, y: number, z: number): [number, number, number] {
  return [
    -.0548755604 * x - .8734370902 * y - .4838350155 * z,
    -.8676661490 * x - .1980763734 * y + .4559837762 * z,
    -.4941094279 * x + .4448296300 * y - .7469822445 * z,
  ]
}

export function equatorialDirection(raDeg: number, decDeg: number) {
  const a = raDeg * Math.PI / 180
  const d = decDeg * Math.PI / 180
  return equatorialToScene(Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d))
}
