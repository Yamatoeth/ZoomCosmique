const matter = .315
const hubbleTimeYears = 3.085677581491367e19 / 67.4 / (365.25 * 86400)

/** Flat ΛCDM with Planck 2018 parameters, neglecting radiation at DESI redshifts. */
export function cosmicDistances(redshift: number) {
  // Integrate in log(1+z) using the midpoint rule. The comoving distance
  // has one extra factor of (1+z) relative to the lookback integral.
  const steps = 128
  const step = Math.log1p(redshift) / steps
  let radial = 0
  let time = 0
  for (let i = 0; i < steps; i++) {
    const expansion = Math.exp((i + .5) * step)
    const inverseH = 1 / Math.sqrt(matter * expansion ** 3 + 1 - matter)
    radial += expansion * inverseH
    time += inverseH
  }
  return { distanceLy: radial * step * hubbleTimeYears, lightTravelYears: time * step * hubbleTimeYears }
}
