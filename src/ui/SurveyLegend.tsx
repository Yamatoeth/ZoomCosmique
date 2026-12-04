import { useScaleStore } from '../state/useScaleStore'

export function SurveyLegend() {
  const zone = useScaleStore(s => s.L > 25.4 ? 'desi' : s.L > 18.8 && s.L < 21.7 ? 'milky-way' : s.L > 16 && s.L <= 18.8 ? 'stars' : null)
  const hidden = useScaleStore(s => s.hiddenFamilies)
  if (!zone) return null
  const items = zone === 'desi'
    ? [['desi-galaxy', 'DESI galaxies'], ['desi-quasar', 'DESI quasars']] as const
    : zone === 'stars' ? [['exoplanet', 'Exoplanet systems']] as const
    : [['exoplanet', 'Exoplanet systems'], ['pulsar', 'ATNF pulsars'], ['snr', 'Supernova remnants']] as const
  const visible = items.filter(([family]) => !hidden.includes(family))
  if (!visible.length) return null
  return <div className="survey-legend" data-hud-block aria-label="Observed objects">
    {visible.map(([family, name]) => <span key={family} data-family={family}>{name}</span>)}
  </div>
}
