import { visitTarget } from '../core/visitTargets'
import { useScaleStore } from '../state/useScaleStore'
import { dateFromJd, jdFromDate, MAX_JD, MIN_JD, RATES, REAL_TIME, useTimeStore } from '../state/useTimeStore'

const dateFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
const isoDate = (jd: number) => dateFromJd(jd).toISOString().slice(0, 10)

function rateLabel(rate: number) {
  const size = Math.abs(rate)
  const speed = size === REAL_TIME ? 'Real time' : size === 1 ? '1 day/s' : size === 7 ? '1 week/s' : size === 30 ? '1 month/s' : '1 year/s'
  return rate < 0 ? `◀ ${speed}` : speed
}

/** Planets, small bodies and Voyager 1 move with this date. Shown where their motion can be seen. */
export function TimeControls() {
  const shown = useScaleStore(s => {
    // A visit outside the solar system (Sagittarius A* sits at these scales) hides the date.
    if (s.visit) return Boolean(visitTarget(s.visit.id)?.solarSystem)
    return s.L > 10.3 && s.L < 15.2
  })
  // Day resolution keeps re-renders rare in real time.
  const day = useTimeStore(s => Math.floor(s.jd + .5))
  const rate = useTimeStore(s => s.rate)
  const paused = useTimeStore(s => s.paused)
  const live = useTimeStore(s => s.live)
  const { setRate, togglePause, setJd, resetToNow } = useTimeStore.getState()
  if (!shown) return null

  const index = RATES.indexOf(rate as typeof RATES[number])
  const step = (direction: number) => setRate(RATES[Math.min(RATES.length - 1, Math.max(0, index + direction))]!)
  const jd = day - .5

  return <section className="time-controls" aria-label="Solar System date" data-hud-block>
    <div className="time-date">
      <span className="caption">Solar System date</span>
      <label>
        <span className="sr-only">Choose a date between 1800 and 2050</span>
        <input type="date" value={isoDate(jd)} min={isoDate(MIN_JD)} max={isoDate(MAX_JD)} onChange={event => {
          const date = event.currentTarget.valueAsDate
          if (date) setJd(jdFromDate(date))
        }} />
      </label>
      <output className="time-rate" aria-live="polite" title={dateFormat.format(dateFromJd(jd))}>
        {live ? 'Live' : paused ? 'Paused' : rateLabel(rate)}
      </output>
    </div>
    <div className="time-actions">
      <button type="button" className="mode icon-button" disabled={index === 0} onClick={() => step(-1)}
        aria-label="Slower, or back in time" title="Slower, or back in time">«</button>
      <button type="button" className="mode icon-button" onClick={togglePause}
        aria-label={paused ? 'Resume time' : 'Pause time'} title={paused ? 'Resume time' : 'Pause time'}>
        <span aria-hidden="true">{paused ? '▶' : 'Ⅱ'}</span>
      </button>
      <button type="button" className="mode icon-button" disabled={index === RATES.length - 1} onClick={() => step(1)}
        aria-label="Faster forward in time" title="Faster forward in time">»</button>
      <button type="button" className="mode" disabled={live} onClick={resetToNow}>Now</button>
    </div>
  </section>
}
