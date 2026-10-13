import { createTheme } from '@mui/material/styles'

export const theme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: '#1a3a4a',
      light: '#2d5a6e',
      dark: '#0f2430',
    },
    secondary: {
      main: '#c4784a',
    },
    background: {
      default: '#eef2f4',
      paper: '#f7f9fa',
    },
    text: {
      primary: '#1a2428',
      secondary: '#5a6a72',
    },
    divider: 'rgba(26, 58, 74, 0.12)',
  },
  typography: {
    fontFamily: '"Manrope", "Segoe UI", sans-serif',
    h1: {
      fontFamily: '"Literata", Georgia, serif',
      fontWeight: 600,
      letterSpacing: '-0.02em',
    },
    h2: {
      fontFamily: '"Literata", Georgia, serif',
      fontWeight: 600,
      letterSpacing: '-0.01em',
    },
    h3: {
      fontFamily: '"Literata", Georgia, serif',
      fontWeight: 600,
    },
    h4: {
      fontFamily: '"Literata", Georgia, serif',
      fontWeight: 600,
    },
    h5: {
      fontFamily: '"Literata", Georgia, serif',
      fontWeight: 600,
    },
    h6: {
      fontFamily: '"Literata", Georgia, serif',
      fontWeight: 600,
    },
    button: {
      textTransform: 'none',
      fontWeight: 600,
    },
  },
  shape: {
    borderRadius: 10,
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        html: {
          scrollBehavior: 'smooth',
        },
        body: {
          backgroundImage:
            'radial-gradient(ellipse at top left, rgba(45, 90, 110, 0.08), transparent 50%), radial-gradient(ellipse at bottom right, rgba(196, 120, 74, 0.06), transparent 45%)',
          backgroundAttachment: 'fixed',
        },
      },
    },
  },
})
