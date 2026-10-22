import Box from '@mui/material/Box'
import CircularProgress from '@mui/material/CircularProgress'

/** Центрированный лоадер на весь viewport (как PageShell — без прыжка layout). */
export function PageLoading() {
  return (
    <Box
      sx={{
        height: '100dvh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        px: 2,
        boxSizing: 'border-box',
      }}
    >
      <CircularProgress size={32} />
    </Box>
  )
}
