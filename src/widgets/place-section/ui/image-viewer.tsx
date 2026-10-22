import ChevronLeftIcon from '@mui/icons-material/ChevronLeft'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import CloseIcon from '@mui/icons-material/Close'
import RestartAltIcon from '@mui/icons-material/RestartAlt'
import RotateRightIcon from '@mui/icons-material/RotateRight'
import ZoomInIcon from '@mui/icons-material/ZoomIn'
import ZoomOutIcon from '@mui/icons-material/ZoomOut'
import Box from '@mui/material/Box'
import Dialog from '@mui/material/Dialog'
import IconButton from '@mui/material/IconButton'
import Stack from '@mui/material/Stack'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type WheelEvent as ReactWheelEvent,
} from 'react'
import { assetUrl } from '@entities/place/lib'
import type { PlaceImage } from '@entities/place/model'
import { useHistoryOverlay } from '@shared/lib/history-overlay'

type Props = {
  images: PlaceImage[]
  /** null — закрыт */
  index: number | null
  onClose: () => void
  onIndexChange: (index: number) => void
}

type Point = { x: number; y: number }

type GestureState =
  | { mode: 'none' }
  | {
      mode: 'pan'
      pointerId: number
      startX: number
      startY: number
      originX: number
      originY: number
    }
  | {
      mode: 'swipe'
      pointerId: number
      startX: number
      startY: number
    }
  | {
      mode: 'pinch'
      startDistance: number
      startScale: number
      startOffset: Point
      startMidpoint: Point
    }

const MIN_SCALE = 1
const MAX_SCALE = 4
const SCALE_STEP = 0.25
const DOUBLE_TAP_SCALE = 2.5
const SWIPE_THRESHOLD_PX = 50
const EDGE_RUBBER = 0.28
const TAP_MOVE_SLOP_PX = 40
const DOUBLE_TAP_MS = 300
const DOUBLE_TAP_SLOP_PX = 48

function clampScale(value: number) {
  return Math.min(MAX_SCALE, Math.max(MIN_SCALE, value))
}

function distance(a: Point, b: Point) {
  return Math.hypot(b.x - a.x, b.y - a.y)
}

function midpoint(a: Point, b: Point): Point {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
}

function pointerPoint(event: ReactPointerEvent): Point {
  return { x: event.clientX, y: event.clientY }
}

/** Держит увеличенное фото в пределах контейнера (transform-origin: center). */
function clampOffsetToBounds(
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

function prefetchAdjacent(images: PlaceImage[], centerIndex: number) {
  for (const i of [centerIndex - 1, centerIndex + 1]) {
    if (i < 0 || i >= images.length) continue
    const preload = new window.Image()
    preload.src = assetUrl(images[i].link)
  }
}

export function ImageViewer({ images, index, onClose, onIndexChange }: Props) {
  const open = index !== null && images.length > 0
  const safeIndex =
    index === null || images.length === 0
      ? 0
      : Math.min(Math.max(0, index), images.length - 1)
  const image = open ? images[safeIndex] : null
  const canNavigate = images.length > 1
  const canPrev = canNavigate && safeIndex > 0
  const canNext = canNavigate && safeIndex < images.length - 1

  useHistoryOverlay(open, onClose)
  const [scale, setScale] = useState(1)
  const [rotation, setRotation] = useState(0)
  const [offset, setOffset] = useState<Point>({ x: 0, y: 0 })
  const [dragX, setDragX] = useState(0)
  const [gesturing, setGesturing] = useState(false)

  const containerRef = useRef<HTMLDivElement | null>(null)
  const imageRef = useRef<HTMLImageElement | null>(null)
  const pointersRef = useRef(new Map<number, Point>())
  const gestureRef = useRef<GestureState>({ mode: 'none' })
  const scaleRef = useRef(scale)
  const offsetRef = useRef(offset)
  const rotationRef = useRef(rotation)
  const dragXRef = useRef(0)
  const indexRef = useRef(safeIndex)
  const onIndexChangeRef = useRef(onIndexChange)
  const lastTapRef = useRef<{ t: number; x: number; y: number } | null>(null)

  scaleRef.current = scale
  offsetRef.current = offset
  rotationRef.current = rotation
  dragXRef.current = dragX
  indexRef.current = safeIndex
  onIndexChangeRef.current = onIndexChange

  const commitOffset = (next: Point, nextScale = scaleRef.current) => {
    const clamped = clampOffsetToBounds(
      next,
      nextScale,
      rotationRef.current,
      containerRef.current,
      imageRef.current,
    )
    setOffset(clamped)
    offsetRef.current = clamped
    return clamped
  }

  const setDrag = (next: number) => {
    dragXRef.current = next
    setDragX(next)
  }

  const reset = useCallback(() => {
    setScale(1)
    setRotation(0)
    setOffset({ x: 0, y: 0 })
    dragXRef.current = 0
    setDragX(0)
    setGesturing(false)
    pointersRef.current.clear()
    gestureRef.current = { mode: 'none' }
    lastTapRef.current = null
  }, [])

  useEffect(() => {
    if (open) reset()
  }, [open, image?.link, reset])

  /** Родитель мог передать индекс вне диапазона — синхронизируем. */
  useEffect(() => {
    if (index === null || images.length === 0) return
    if (index !== safeIndex) onIndexChange(safeIndex)
  }, [index, safeIndex, images.length, onIndexChange])

  useEffect(() => {
    if (!open) return
    prefetchAdjacent(images, safeIndex)
  }, [open, images, safeIndex])

  const goTo = useCallback(
    (nextIndex: number) => {
      if (scaleRef.current > 1) return
      if (nextIndex < 0 || nextIndex >= images.length || nextIndex === indexRef.current) return
      onIndexChangeRef.current(nextIndex)
    },
    [images.length],
  )

  const goPrev = useCallback(() => goTo(indexRef.current - 1), [goTo])
  const goNext = useCallback(() => goTo(indexRef.current + 1), [goTo])

  useEffect(() => {
    if (!open || !canNavigate) return

    const onKeyDown = (event: KeyboardEvent) => {
      if (scaleRef.current > 1) return
      if (event.key === 'ArrowLeft') {
        event.preventDefault()
        goPrev()
      } else if (event.key === 'ArrowRight') {
        event.preventDefault()
        goNext()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, canNavigate, goPrev, goNext])

  const applyScale = (next: number) => {
    const clamped = clampScale(next)
    setScale(clamped)
    scaleRef.current = clamped
    if (clamped === 1) setDrag(0)
    commitOffset(clamped === 1 ? { x: 0, y: 0 } : offsetRef.current, clamped)
    return clamped
  }

  const zoomBy = (delta: number) => {
    applyScale(scaleRef.current + delta)
  }

  /** Двойной тап: зум к точке / сброс. Origin center → offset = V·(1−S). */
  const toggleDoubleTapZoom = (clientX: number, clientY: number) => {
    setDrag(0)
    if (scaleRef.current > 1) {
      applyScale(1)
      return
    }

    const container = containerRef.current
    const next = DOUBLE_TAP_SCALE
    if (!container) {
      applyScale(next)
      return
    }

    const rect = container.getBoundingClientRect()
    const cx = rect.left + rect.width / 2
    const cy = rect.top + rect.height / 2
    setScale(next)
    scaleRef.current = next
    commitOffset(
      {
        x: (clientX - cx) * (1 - next),
        y: (clientY - cy) * (1 - next),
      },
      next,
    )
  }

  const rotateBy90 = () => {
    const nextRotation = rotationRef.current + 90
    setRotation(nextRotation)
    rotationRef.current = nextRotation
    commitOffset(offsetRef.current)
  }

  const beginPan = (event: ReactPointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId)
    gestureRef.current = {
      mode: 'pan',
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: offsetRef.current.x,
      originY: offsetRef.current.y,
    }
    setGesturing(true)
  }

  const beginSwipe = (event: ReactPointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId)
    gestureRef.current = {
      mode: 'swipe',
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
    }
    setGesturing(true)
  }

  const beginPinch = () => {
    setDrag(0)
    const points = [...pointersRef.current.values()]
    if (points.length < 2) return
    const [a, b] = points
    const dist = distance(a, b)
    if (dist <= 0) return
    gestureRef.current = {
      mode: 'pinch',
      startDistance: dist,
      startScale: scaleRef.current,
      startOffset: { ...offsetRef.current },
      startMidpoint: midpoint(a, b),
    }
    setGesturing(true)
  }

  const swipeDragX = (gesture: Extract<GestureState, { mode: 'swipe' }>, clientX: number) => {
    let dx = clientX - gesture.startX
    const atStart = indexRef.current <= 0
    const atEnd = indexRef.current >= images.length - 1
    if ((atStart && dx > 0) || (atEnd && dx < 0)) dx *= EDGE_RUBBER
    return dx
  }

  const finishSwipe = (gesture: Extract<GestureState, { mode: 'swipe' }>, clientX: number, clientY: number) => {
    const dx = clientX - gesture.startX
    const dy = clientY - gesture.startY
    const horizontal = Math.abs(dx) > Math.abs(dy)
    const committed =
      horizontal && Math.abs(dx) >= SWIPE_THRESHOLD_PX && scaleRef.current <= 1

    if (committed) {
      lastTapRef.current = null
      if (dx < 0) goNext()
      else goPrev()
      // при смене кадра reset() обнулит drag; если край — отпружиним ниже
      if (
        (dx < 0 && indexRef.current >= images.length - 1) ||
        (dx > 0 && indexRef.current <= 0)
      ) {
        setDrag(0)
      }
      return
    }

    setDrag(0)
  }

  /** Короткое касание без увода — кандидат на double-tap. true = сработал double-tap. */
  const registerTap = (clientX: number, clientY: number, startX: number, startY: number) => {
    const moved = Math.hypot(clientX - startX, clientY - startY)
    if (moved > TAP_MOVE_SLOP_PX) {
      lastTapRef.current = null
      return false
    }

    const now = Date.now()
    const prev = lastTapRef.current
    if (
      prev &&
      now - prev.t <= DOUBLE_TAP_MS &&
      Math.hypot(clientX - prev.x, clientY - prev.y) <= DOUBLE_TAP_SLOP_PX
    ) {
      lastTapRef.current = null
      toggleDoubleTapZoom(clientX, clientY)
      return true
    }

    lastTapRef.current = { t: now, x: clientX, y: clientY }
    return false
  }

  const handleWheel = (event: ReactWheelEvent) => {
    event.preventDefault()
    zoomBy(event.deltaY < 0 ? SCALE_STEP : -SCALE_STEP)
  }

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    event.preventDefault()
    pointersRef.current.set(event.pointerId, pointerPoint(event))

    if (pointersRef.current.size >= 2) {
      beginPinch()
      return
    }

    if (scaleRef.current > 1) {
      beginPan(event)
      return
    }

    // swipe-трек и при одном кадре — нужен для double-tap / follow-finger
    beginSwipe(event)
  }

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!pointersRef.current.has(event.pointerId)) return
    event.preventDefault()
    pointersRef.current.set(event.pointerId, pointerPoint(event))

    const gesture = gestureRef.current

    if (gesture.mode === 'pinch') {
      const points = [...pointersRef.current.values()]
      if (points.length < 2) return
      const [a, b] = points
      const dist = distance(a, b)
      if (dist <= 0) return

      const nextScale = applyScale(gesture.startScale * (dist / gesture.startDistance))
      const mid = midpoint(a, b)
      commitOffset(
        {
          x: gesture.startOffset.x + (mid.x - gesture.startMidpoint.x),
          y: gesture.startOffset.y + (mid.y - gesture.startMidpoint.y),
        },
        nextScale,
      )
      return
    }

    if (gesture.mode === 'pan' && gesture.pointerId === event.pointerId) {
      commitOffset({
        x: gesture.originX + (event.clientX - gesture.startX),
        y: gesture.originY + (event.clientY - gesture.startY),
      })
      return
    }

    if (gesture.mode === 'swipe' && gesture.pointerId === event.pointerId) {
      const dy = event.clientY - gesture.startY
      const dx = event.clientX - gesture.startX
      // вертикальный жест — не тянем кадр вбок
      if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 12) {
        setDrag(0)
        return
      }
      setDrag(swipeDragX(gesture, event.clientX))
    }
  }

  const handlePointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    const gesture = gestureRef.current
    let doubleTapped = false

    if (
      (gesture.mode === 'swipe' || gesture.mode === 'pan') &&
      gesture.pointerId === event.pointerId
    ) {
      doubleTapped = registerTap(event.clientX, event.clientY, gesture.startX, gesture.startY)
    }

    if (gesture.mode === 'swipe' && gesture.pointerId === event.pointerId) {
      if (doubleTapped) setDrag(0)
      else finishSwipe(gesture, event.clientX, event.clientY)
    }

    pointersRef.current.delete(event.pointerId)

    if (pointersRef.current.size >= 2) {
      beginPinch()
      return
    }

    if (pointersRef.current.size === 1 && scaleRef.current > 1) {
      const [remainingId, point] = [...pointersRef.current.entries()][0]
      try {
        event.currentTarget.setPointerCapture(remainingId)
      } catch {
        // pointer may already be released by the browser
      }
      gestureRef.current = {
        mode: 'pan',
        pointerId: remainingId,
        startX: point.x,
        startY: point.y,
        originX: offsetRef.current.x,
        originY: offsetRef.current.y,
      }
      setGesturing(true)
      return
    }

    gestureRef.current = { mode: 'none' }
    setGesturing(false)
  }

  const caption =
    image && images.length > 1
      ? `${safeIndex + 1} / ${images.length}${image.title ? ` · ${image.title}` : ''}`
      : (image?.title ?? '')

  const showNavControls = canNavigate && scale <= 1
  const translateX = offset.x + dragX

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullScreen
      slotProps={{
        paper: {
          sx: {
            bgcolor: 'rgba(10, 16, 20, 0.94)',
            backgroundImage: 'none',
          },
        },
      }}
    >
      <Stack
        direction="row"
        spacing={1}
        sx={{
          position: 'absolute',
          top: 12,
          right: 12,
          zIndex: 2,
          bgcolor: 'rgba(0,0,0,0.45)',
          borderRadius: 2,
          p: 0.5,
        }}
      >
        <Tooltip title="Увеличить">
          <IconButton color="inherit" onClick={() => zoomBy(SCALE_STEP)} aria-label="Увеличить">
            <ZoomInIcon sx={{ color: '#fff' }} />
          </IconButton>
        </Tooltip>
        <Tooltip title="Уменьшить">
          <IconButton color="inherit" onClick={() => zoomBy(-SCALE_STEP)} aria-label="Уменьшить">
            <ZoomOutIcon sx={{ color: '#fff' }} />
          </IconButton>
        </Tooltip>
        <Tooltip title="Повернуть">
          <IconButton color="inherit" onClick={rotateBy90} aria-label="Повернуть">
            <RotateRightIcon sx={{ color: '#fff' }} />
          </IconButton>
        </Tooltip>
        <Tooltip title="Сбросить">
          <IconButton color="inherit" onClick={reset} aria-label="Сбросить">
            <RestartAltIcon sx={{ color: '#fff' }} />
          </IconButton>
        </Tooltip>
        <Tooltip title="Закрыть">
          <IconButton color="inherit" onClick={onClose} aria-label="Закрыть">
            <CloseIcon sx={{ color: '#fff' }} />
          </IconButton>
        </Tooltip>
      </Stack>

      {showNavControls && canPrev ? (
        <IconButton
          onClick={goPrev}
          aria-label="Предыдущее фото"
          sx={{
            position: 'absolute',
            left: 8,
            top: '50%',
            transform: 'translateY(-50%)',
            zIndex: 2,
            bgcolor: 'rgba(0,0,0,0.45)',
            color: '#fff',
            '&:hover': { bgcolor: 'rgba(0,0,0,0.6)' },
            display: { xs: 'none', sm: 'inline-flex' },
          }}
        >
          <ChevronLeftIcon />
        </IconButton>
      ) : null}

      {showNavControls && canNext ? (
        <IconButton
          onClick={goNext}
          aria-label="Следующее фото"
          sx={{
            position: 'absolute',
            right: 8,
            top: '50%',
            transform: 'translateY(-50%)',
            zIndex: 2,
            bgcolor: 'rgba(0,0,0,0.45)',
            color: '#fff',
            '&:hover': { bgcolor: 'rgba(0,0,0,0.6)' },
            display: { xs: 'none', sm: 'inline-flex' },
          }}
        >
          <ChevronRightIcon />
        </IconButton>
      ) : null}

      {image ? (
        <Box
          ref={containerRef}
          onWheel={handleWheel}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          sx={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
            cursor: scale > 1 ? (gesturing ? 'grabbing' : 'grab') : 'default',
            touchAction: 'none',
            userSelect: 'none',
          }}
        >
          <Box
            component="img"
            ref={imageRef}
            src={assetUrl(image.link)}
            alt={image.title}
            draggable={false}
            sx={{
              maxWidth: '92vw',
              maxHeight: '82vh',
              objectFit: 'contain',
              transform: `translate(${translateX}px, ${offset.y}px) scale(${scale}) rotate(${rotation}deg)`,
              transition: gesturing ? 'none' : 'transform 0.2s ease',
              transformOrigin: 'center center',
              pointerEvents: 'none',
            }}
          />
        </Box>
      ) : null}

      {image && caption ? (
        <Typography
          variant="body2"
          sx={{
            position: 'absolute',
            left: 16,
            right: 16,
            bottom: 16,
            textAlign: 'center',
            color: 'rgba(255,255,255,0.85)',
          }}
        >
          {caption}
        </Typography>
      ) : null}
    </Dialog>
  )
}
