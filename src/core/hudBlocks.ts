type Rect = Pick<DOMRect, 'left' | 'top' | 'right' | 'bottom'>

export function rectanglesOverlap(a: Rect, b: Rect, pad = 4) {
  return a.left < b.right + pad && a.right > b.left - pad && a.top < b.bottom + pad && a.bottom > b.top - pad
}

let lastFrame = -1
let blocks: Rect[] = []

/** All three projection passes share the same DOM measurements for each frame. */
export function hudBlocks(frame: number) {
  if (frame !== lastFrame) {
    lastFrame = frame
    blocks = []
    const immersive = document.querySelector('.hud.immersive') !== null
    for (const element of document.querySelectorAll<HTMLElement>('[data-hud-block]')) {
      if ((immersive || element.classList.contains('landmark-name')) && getComputedStyle(element).visibility !== 'visible') continue
      const rect = element.getBoundingClientRect()
      if (rect.width && rect.height) blocks.push(rect)
    }
  }
  return blocks
}
