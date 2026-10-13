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

type Props = {
  image: PlaceImage | null
  onClose: () => void
}

const MIN_SCALE = 1
const MAX_SCALE = 4
const SCALE_STEP = 0.25

export function ImageViewer({ image, onClose }: Props) {
  const open = Boolean(image)
  const [scale, setScale] = useState(1)
  const [rotation, setRotation] = useState(0)
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const [dragging, setDragging] = useState(false)
  const dragRef = useRef({
    startX: 0,
    startY: 0,
    originX: 0,
    originY: 0,
  })

  const reset = useCallback(() => {
    setScale(1)
    setRotation(0)
    setOffset({ x: 0, y: 0 })
    setDragging(false)
  }, [])

  useEffect(() => {
    if (open) reset()
  }, [open, image?.link, reset])

  const zoomBy = (delta: number) => {
    setScale((prev) => {
      const next = Math.min(MAX_SCALE, Math.max(MIN_SCALE, prev + delta))
      if (next === 1) setOffset({ x: 0, y: 0 })
      return next
    })
  }

  const handleWheel = (event: ReactWheelEvent) => {
    event.preventDefault()
    zoomBy(event.deltaY < 0 ? SCALE_STEP : -SCALE_STEP)
  }

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (scale <= 1) return
    event.currentTarget.setPointerCapture(event.pointerId)
    dragRef.current = {
      startX: event.clientX,
      startY: event.clientY,
      originX: offset.x,
      originY: offset.y,
    }
    setDragging(true)
  }

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragging) return
    setOffset({
      x: dragRef.current.originX + (event.clientX - dragRef.current.startX),
      y: dragRef.current.originY + (event.clientY - dragRef.current.startY),
    })
  }

  const handlePointerUp = () => {
    setDragging(false)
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
          <IconButton
            color="inherit"
            onClick={() => setRotation((prev) => prev + 90)}
            aria-label="Повернуть"
          >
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
            cursor: scale > 1 ? (dragging ? 'grabbing' : 'grab') : 'default',
            touchAction: 'none',
            userSelect: 'none',
          }}
        >
          <Box
            component="img"
            src={assetUrl(image.link)}
            alt={image.title}
            draggable={false}
            sx={{
              maxWidth: '92vw',
              maxHeight: '82vh',
              objectFit: 'contain',
              transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale}) rotate(${rotation}deg)`,
              transition: dragging ? 'none' : 'transform 0.15s ease',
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
