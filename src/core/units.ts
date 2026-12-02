import { AU } from '../data/orbits'

const LIGHT_YEAR = 9.4607e15

/** Rounds to three significant figures, then formats with U.S. English separators. */
function readable(value: number) {
  const digits = Math.max(0, 2 - Math.floor(Math.log10(Math.abs(value))))
  const rounded = Number(value.toPrecision(3))
  return rounded.toLocaleString('en-US', { maximumFractionDigits: Math.min(digits, 2) })
}

export function formatYears(years: number) {
  if (years >= 1e9) return `${readable(years / 1e9)} billion years`
  if (years >= 1e6) return `${readable(years / 1e6)} million years`
  return `${readable(years)} ${years === 1 ? 'year' : 'years'}`
}

export function formatScientific(value: number) {
  const exponent = Math.floor(Math.log10(value))
  const mantissa = Number((value / 10 ** exponent).toPrecision(3))
  const superscript = String(exponent + Number(mantissa === 10)).replace(/./g, c => c === '-' ? '⁻' : '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(c)]!)
  return `${readable(mantissa === 10 ? 1 : mantissa)}·10${superscript}`
}

/** A length in the most readable unit, from the Planck scale to billions of light-years. */
export function formatLength(meters: number) {
  if (meters < 1e-24) return `${formatScientific(meters)} m`
  if (meters < 1e-21) return `${readable(meters * 1e24)} ym`
  if (meters < 1e-18) return `${readable(meters * 1e21)} zm`
  if (meters < 1e-15) return `${readable(meters * 1e18)} am`
  if (meters < 1e-12) return `${readable(meters * 1e15)} fm`
  if (meters < 1e-9) return `${readable(meters * 1e12)} pm`
  if (meters < 1e-6) return `${readable(meters * 1e9)} nm`
  if (meters < 1e-3) return `${readable(meters * 1e6)} µm`
  if (meters < 1e-2) return `${readable(meters * 1e3)} mm`
  if (meters < 1) return `${readable(meters * 100)} cm`
  if (meters < 1e3) return `${readable(meters)} m`
  if (meters < 1.5e10) return `${readable(meters / 1e3)} km`
  if (meters < .1 * LIGHT_YEAR) return `${readable(meters / AU)} AU`
  const ly = meters / LIGHT_YEAR
  if (ly >= 1e9) return `${readable(ly / 1e9)} billion ly`
  if (ly >= 1e6) return `${readable(ly / 1e6)} million ly`
  return `${readable(ly)} ly`
}

/** Largest 1, 2 or 5 × 10ⁿ length not above `meters`. */
export function niceLength(meters: number) {
  const power = 10 ** Math.floor(Math.log10(meters))
  const mantissa = meters / power
  return (mantissa >= 5 ? 5 : mantissa >= 2 ? 2 : 1) * power
}
