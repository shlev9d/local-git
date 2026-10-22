import Box from '@mui/material/Box'
import Typography, { type TypographyProps } from '@mui/material/Typography'
import type { ReactNode } from 'react'
import {
  isEmptyRichText,
  looksLikeHtml,
  plainTextToEditorHtml,
  sanitizeRichText,
} from '@shared/lib/rich-text'

export type RichTextViewProps = {
  value: string
  emptyFallback?: ReactNode
  variant?: TypographyProps['variant']
  sx?: TypographyProps['sx']
}

export function RichTextView({
  value,
  emptyFallback = null,
  variant = 'body1',
  sx,
}: RichTextViewProps) {
  if (isEmptyRichText(value)) return emptyFallback

  if (!looksLikeHtml(value)) {
    return (
      <Typography variant={variant} sx={{ whiteSpace: 'pre-wrap', lineHeight: 1.7, ...sx }}>
        {value}
      </Typography>
    )
  }

  const html = sanitizeRichText(plainTextToEditorHtml(value))

  return (
    <Box
      component='div'
      sx={{
        typography: variant,
        whiteSpace: 'pre-wrap',
        lineHeight: 1.7,
        wordBreak: 'break-word',
        '& p': { m: 0 },
        '& p + p': { mt: 1 },
        '& strong, & b': { fontWeight: 700 },
        '& em, & i': { fontStyle: 'italic' },
        '& u': { textDecoration: 'underline' },
        '& mark, & span[style*="background-color"]': {
          borderRadius: 0.5,
          px: 0.15,
        },
        ...sx,
      }}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}
