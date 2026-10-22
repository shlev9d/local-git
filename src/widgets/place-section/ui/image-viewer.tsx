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
  image: PlaceImage | null
  onClose: () => void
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
      mode: 'pinch'
      startDistance: number
      startScale: number
      startOffset: Point
      startMidpoint: Point
    }

const MIN_SCALE = 1
const MAX_SCALE = 4
const SCALE_STEP = 0.25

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

export function ImageViewer({ image, onClose }: Props) {
  const open = Boolean(image)
  useHistoryOverlay(open, onClose)
  const [scale, setScale] = useState(1)
  const [rotation, setRotation] = useState(0)
  const [offset, setOffset] = useState<Point>({ x: 0, y: 0 })
  const [gesturing, setGesturing] = useState(false)

  const containerRef = useRef<HTMLDivElement | null>(null)
  const imageRef = useRef<HTMLImageElement | null>(null)
  const pointersRef = useRef(new Map<number, Point>())
  const gestureRef = useRef<GestureState>({ mode: 'none' })
  const scaleRef = useRef(scale)
  const offsetRef = useRef(offset)
  const rotationRef = useRef(rotation)

  scaleRef.current = scale
  offsetRef.current = offset
  rotationRef.current = rotation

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

  const reset = useCallback(() => {
    setScale(1)
    setRotation(0)
    setOffset({ x: 0, y: 0 })
    setGesturing(false)
    pointersRef.current.clear()
    gestureRef.current = { mode: 'none' }
  }, [])

  useEffect(() => {
    if (open) reset()
  }, [open, image?.link, reset])

  const applyScale = (next: number) => {
    const clamped = clampScale(next)
    setScale(clamped)
    scaleRef.current = clamped
    commitOffset(clamped === 1 ? { x: 0, y: 0 } : offsetRef.current, clamped)
    return clamped
  }

  const zoomBy = (delta: number) => {
    applyScale(scaleRef.current + delta)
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

  const beginPinch = () => {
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
    }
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
    }
  }

  const handlePointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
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
              transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale}) rotate(${rotation}deg)`,
              transition: gesturing ? 'none' : 'transform 0.15s ease',
              transformOrigin: 'center center',
              pointerEvents: 'none',
            }}
          />
        </Box>
      ) : null}

      {image ? (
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
          {image.title}
        </Typography>
      ) : null}
    </Dialog>
  )
}
