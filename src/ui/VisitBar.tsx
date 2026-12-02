import { visitTarget } from '../core/visitTargets'
import { useScaleStore } from '../state/useScaleStore'

/** While visiting an object: its name and the way back to the usual path. */
export function VisitBar() {
  const visit = useScaleStore(s => s.visit && !s.leaving ? s.visit.id : null)
  const leave = useScaleStore(s => s.leaveVisit)
  if (!visit) return null
  return <div className="visit-bar" data-hud-block>
    <span role="status">Visiting · <strong>{visitTarget(visit)?.name}</strong></span>
    <button type="button" className="mode" onClick={leave}>← Back to exploration</button>
  </div>
}
