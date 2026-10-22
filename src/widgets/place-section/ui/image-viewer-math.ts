export type Point = { x: number; y: number }

export const MIN_SCALE = 1
export const MAX_SCALE = 4
export const SCALE_STEP = 0.25
export const DOUBLE_TAP_SCALE = 2.5
export const SWIPE_THRESHOLD_PX = 50
export const EDGE_RUBBER = 0.28
export const TAP_MOVE_SLOP_PX = 40
export const DOUBLE_TAP_MS = 300
export const DOUBLE_TAP_SLOP_PX = 48

export function clampScale(value: number) {
  return Math.min(MAX_SCALE, Math.max(MIN_SCALE, value))
}

export function distance(a: Point, b: Point) {
  return Math.hypot(b.x - a.x, b.y - a.y)
}

export function midpoint(a: Point, b: Point): Point {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
}

/** Держит увеличенное фото в пределах контейнера (transform-origin: center). */
export function clampOffsetToBounds(
  offset: Point,
  scale: number,
  rotation: number,
  container: HTMLElement | null,
  img: HTMLElement | null,
): Point {
  if (!container || !img || scale <= 1) return { x: 0, y: 0 }

  const layoutW = img.offsetWidth
  const layoutH = img.offsetHeight
  const quarterTurns = (((rotation % 360) + 360) % 360) / 90
  const swapped = quarterTurns % 2 === 1
  const visualW = (swapped ? layoutH : layoutW) * scale
  const visualH = (swapped ? layoutW : layoutH) * scale
  const maxX = Math.max(0, (visualW - container.clientWidth) / 2)
  const maxY = Math.max(0, (visualH - container.clientHeight) / 2)

  return {
    x: Math.min(maxX, Math.max(-maxX, offset.x)),
    y: Math.min(maxY, Math.max(-maxY, offset.y)),
  }
}
