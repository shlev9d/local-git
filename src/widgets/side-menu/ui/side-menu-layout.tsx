import Box from '@mui/material/Box'
import type { Theme } from '@mui/material/styles'
import type { SystemStyleObject } from '@mui/system'
import type { ReactNode } from 'react'
import { SIDE_MENU_WIDTH_PX } from '../lib'

type Props = {
  menu: ReactNode
  children: ReactNode
  mainSx?: SystemStyleObject<Theme>
}

/** Сетка: контент + SideMenu (desktop колонка / mobile overlay). */
export function SideMenuLayout({ menu, children, mainSx }: Props) {
  return (
    <Box
      sx={{
        display: 'grid',
        // minmax(0, 1fr): иначе 1fr = minmax(auto, 1fr) и широкие img раздувают колонку
        gridTemplateColumns: {
          xs: 'minmax(0, 1fr)',
          md: `minmax(0, 1fr) ${SIDE_MENU_WIDTH_PX}px`,
        },
        gap: { xs: 2, md: 4 },
        alignItems: 'start',
        width: '100%',
        minWidth: 0,
      }}
    >
      <Box sx={{ minWidth: 0, width: '100%', ...mainSx }}>{children}</Box>
      {menu}
    </Box>
  )
}
