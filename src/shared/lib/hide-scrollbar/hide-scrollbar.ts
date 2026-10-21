import type { SxProps, Theme } from '@mui/material/styles'

/** Скрыть полосу, оставить прокрутку (Firefox / IE / WebKit). */
export const hideScrollbarSx = {
  scrollbarWidth: 'none',
  msOverflowStyle: 'none',
  '&::-webkit-scrollbar': { display: 'none' },
} as const satisfies SxProps<Theme>
