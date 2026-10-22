import Box from '@mui/material/Box'
import CircularProgress from '@mui/material/CircularProgress'
import Typography from '@mui/material/Typography'

export type PageLoadingProps = {
  label?: string
}

/** Центрированный лоадер на весь viewport (как PageShell — без прыжка layout). */
export function PageLoading({ label }: PageLoadingProps) {
  return (
    <Box
      sx={{
        height: '100dvh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: label ? 1.5 : 0,
        px: 2,
        boxSizing: 'border-box',
      }}
    >
      <CircularProgress size={32} />
      {label ? (
        <Typography variant='body2' color='text.secondary' align='center'>
          {label}
        </Typography>
      ) : null}
    </Box>
  )
}
