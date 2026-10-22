import Box from '@mui/material/Box'
import type { SxProps, Theme } from '@mui/material/styles'
import type { ReactNode } from 'react'
import { SIDE_MENU_WIDTH_PX } from '../lib'

type Props = {
  menu: ReactNode
  children: ReactNode
  mainSx?: SxProps<Theme>
}

/** Сетка: контент + SideMenu (desktop колонка / mobile overlay). */
export function SideMenuLayout({ menu, children, mainSx }: Props) {
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: {
          xs: '1fr',
          md: `minmax(0, 1fr) ${SIDE_MENU_WIDTH_PX}px`,
        },
        gap: { xs: 2, md: 4 },
        alignItems: 'start',
      }}
    >
      <Box sx={mainSx}>{children}</Box>
      {menu}
    </Box>
  )
}
