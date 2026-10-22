import type { Components } from '@mui/material/styles'

export const baselineComponents: Components = {
  MuiCssBaseline: {
    styleOverrides: {
      html: {
        scrollBehavior: 'smooth',
        touchAction: 'manipulation',
      },
      body: {
        touchAction: 'manipulation',
        overscrollBehavior: 'none',
        backgroundImage:
          'radial-gradient(ellipse at top left, rgba(45, 90, 110, 0.08), transparent 50%), radial-gradient(ellipse at bottom right, rgba(196, 120, 74, 0.06), transparent 45%)',
        backgroundAttachment: 'fixed',
      },

    },
  },
}
