import Box from '@mui/material/Box'
import Container from '@mui/material/Container'
import type { Breakpoint, SxProps, Theme } from '@mui/material/styles'
import type { ReactNode, Ref } from 'react'
import { hideScrollbarSx } from '@shared/lib/hide-scrollbar'

export type PageShellProps = {
  maxWidth?: Breakpoint | false
  header?: ReactNode
  footer?: ReactNode
  children: ReactNode
  contentRef?: Ref<HTMLDivElement>
  /** Отступ сверху у скролл-зоны (часто 2 между header и списком). */
  contentGap?: number
  contentSx?: SxProps<Theme>
  footerSx?: SxProps<Theme>
  sx?: SxProps<Theme>
}

function sxList(sx: SxProps<Theme> | undefined): Array<SxProps<Theme>> {
  if (!sx) return []
  return Array.isArray(sx) ? [...sx] : [sx]
}

/**
 * Единый каркас экрана: 100dvh, фиксированные header/footer (если есть),
 * скролл только у контента без полосы.
 */
export function PageShell({
  maxWidth = 'md',
  header,
  footer,
  children,
  contentRef,
  contentGap,
  contentSx,
  footerSx,
  sx,
}: PageShellProps) {
  return (
    <Container
      maxWidth={maxWidth}
      sx={[
        {
          height: '100dvh',
          display: 'flex',
          flexDirection: 'column',
          pt: { xs: 2, md: 3 },
          pb: { xs: 2, md: 3 },
          overflow: 'hidden',
          boxSizing: 'border-box',
        },
        ...sxList(sx),
      ]}
    >
      {header ? <Box sx={{ flexShrink: 0 }}>{header}</Box> : null}

      <Box
        ref={contentRef}
        sx={[
          {
            flex: 1,
            minHeight: 0,
            overflow: 'auto',
            ...(contentGap != null ? { mt: contentGap } : {}),
            ...hideScrollbarSx,
          },
          ...sxList(contentSx),
        ]}
      >
        {children}
      </Box>

      {footer ? (
        <Box sx={[{ flexShrink: 0, pt: 2 }, ...sxList(footerSx)]}>{footer}</Box>
      ) : null}
    </Container>
  )
}
