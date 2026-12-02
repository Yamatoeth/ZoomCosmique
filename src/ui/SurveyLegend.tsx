import { useScaleStore } from '../state/useScaleStore'

export function SurveyLegend() {
  const zone = useScaleStore(s => s.L > 25.4 ? 'desi' : s.L > 18.8 && s.L < 21.7 ? 'milky-way' : null)
  const hidden = useScaleStore(s => s.hiddenFamilies)
  if (!zone) return null
  const items = zone === 'desi'
    ? [['desi-galaxy', 'DESI galaxies'], ['desi-quasar', 'DESI quasars']] as const
    : [['pulsar', 'ATNF pulsars'], ['snr', 'Supernova remnants']] as const
  const visible = items.filter(([family]) => !hidden.includes(family))
  if (!visible.length) return null
  return <div className="survey-legend" data-hud-block aria-label="Observed objects">
    {visible.map(([family, name]) => <span key={family} data-family={family}>{name}</span>)}
  </div>
}
