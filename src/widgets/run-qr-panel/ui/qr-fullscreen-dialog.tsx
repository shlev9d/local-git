import CloseIcon from '@mui/icons-material/Close'
import Box from '@mui/material/Box'
import Dialog from '@mui/material/Dialog'
import IconButton from '@mui/material/IconButton'
import Typography from '@mui/material/Typography'
import { QRCodeSVG } from 'qrcode.react'
import { useHistoryOverlay } from '@shared/lib/history-overlay'

type Props = {
  open: boolean
  url: string
  onClose: () => void
}

export function QrFullscreenDialog({ open, url, onClose }: Props) {
  useHistoryOverlay(open, onClose)

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullScreen
      slotProps={{
        paper: {
          sx: {
            bgcolor: '#000',
            color: '#fff',
          },
        },
      }}
    >
      <IconButton
        aria-label="Закрыть QR"
        onClick={onClose}
        sx={{
          position: 'absolute',
          top: 16,
          right: 16,
          color: '#fff',
          zIndex: 1,
        }}
      >
        <CloseIcon />
      </IconButton>

      <Box
        sx={{
          minHeight: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 3,
          px: 3,
          py: 6,
        }}
      >
        <Typography variant="overline" sx={{ letterSpacing: '0.16em', opacity: 0.7 }}>
          QR для посетителей
        </Typography>
        <Box
          sx={{
            p: 2.5,
            bgcolor: '#fff',
            borderRadius: 2,
            lineHeight: 0,
          }}
        >
          <QRCodeSVG value={url} size={260} marginSize={1} />
        </Box>
        <Typography
          variant="body2"
          sx={{
            maxWidth: 420,
            textAlign: 'center',
            wordBreak: 'break-all',
            opacity: 0.85,
          }}
        >
          {url}
        </Typography>
      </Box>
    </Dialog>
  )
}
