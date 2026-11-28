import { useEffect, useState } from 'react'
import { useReducedMotion } from '../core/useReducedMotion'

export function Subtitles({ text }: { text: string }) {
  const reduced = useReducedMotion()
  const [previous, setPrevious] = useState('')
  useEffect(() => {
    if (text) {
      setPrevious(text)
      return
    }
    const timeout = window.setTimeout(() => setPrevious(''), reduced ? 0 : 300)
    return () => window.clearTimeout(timeout)
  }, [text, reduced])

  const shown = text || previous
  return <>
    <span className="sr-only" role="status">{text}</span>
    {shown && <div className={text ? 'subtitles visible' : 'subtitles'} aria-hidden="true">
      <p key={shown} data-hud-block>{shown}</p>
    </div>}
  </>
}
