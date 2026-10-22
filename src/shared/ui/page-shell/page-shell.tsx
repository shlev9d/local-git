import Box from '@mui/material/Box'
import Container from '@mui/material/Container'
import type { Breakpoint, Theme } from '@mui/material/styles'
import type { SystemStyleObject } from '@mui/system'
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
  contentSx?: SystemStyleObject<Theme>
  footerSx?: SystemStyleObject<Theme>
  /** sx оболочки на весь viewport (можно переопределить pt/pb и т.п.). */
  sx?: SystemStyleObject<Theme>
}

/**
 * Единый каркас экрана: 100dvh, фиксированные header/footer (если есть),
 * скролл на всю ширину (включая боковые поля), контент ограничен maxWidth.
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
    <Box
      sx={{
        height: '100dvh',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        boxSizing: 'border-box',
        pt: { xs: 2, md: 3 },
        pb: { xs: 2, md: 3 },
        ...sx,
      }}
    >
      {header ? (
        <Container maxWidth={maxWidth} sx={{ flexShrink: 0, minWidth: 0 }}>
          {header}
        </Container>
      ) : null}

      <Box
        ref={contentRef}
        sx={{
          flex: 1,
          minHeight: 0,
          minWidth: 0,
          overflow: 'auto',
          overflowX: 'hidden',
          mt: contentGap,
          ...hideScrollbarSx,
        }}
      >
        <Container
          maxWidth={maxWidth}
          sx={{
            boxSizing: 'border-box',
            minHeight: '100%',
            display: 'flex',
            flexDirection: 'column',
            ...contentSx,
          }}
        >
          {children}
        </Container>
      </Box>

      {footer ? (
        <Container maxWidth={maxWidth} sx={{ flexShrink: 0, pt: 2, ...footerSx }}>
          {footer}
        </Container>
      ) : null}
    </Box>
  )
}
