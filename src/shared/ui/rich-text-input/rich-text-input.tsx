import FormatBoldIcon from '@mui/icons-material/FormatBold'
import FormatItalicIcon from '@mui/icons-material/FormatItalic'
import FormatUnderlinedIcon from '@mui/icons-material/FormatUnderlined'
import HighlightIcon from '@mui/icons-material/Highlight'
import Box from '@mui/material/Box'
import FormControl from '@mui/material/FormControl'
import FormHelperText from '@mui/material/FormHelperText'
import FormLabel from '@mui/material/FormLabel'
import IconButton from '@mui/material/IconButton'
import Stack from '@mui/material/Stack'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { plainTextToEditorHtml, sanitizeRichText } from '@shared/lib/rich-text'

const HIGHLIGHT_COLOR = '#FFE082'

export type RichTextInputProps = {
  label?: ReactNode
  helperText?: ReactNode
  value: string
  onChange: (html: string) => void
  fullWidth?: boolean
  disabled?: boolean
  minRows?: number
  maxRows?: number
}

function isHighlightActive(): boolean {
  const value = document.queryCommandValue('hiliteColor').toLowerCase()
  if (!value || value === 'transparent' || value === 'rgba(0, 0, 0, 0)') return false
  if (value === 'rgb(255, 255, 255)' || value === '#ffffff' || value === 'white') return false
  return true
}

export function RichTextInput({
  label,
  helperText,
  value,
  onChange,
  fullWidth = true,
  disabled,
  minRows = 3,
  maxRows = 10,
}: RichTextInputProps) {
  const id = useId()
  const helperId = `${id}-helper`
  const editorRef = useRef<HTMLDivElement>(null)
  const lastEmittedRef = useRef(value)
  const initializedRef = useRef(false)
  const [boldActive, setBoldActive] = useState(false)
  const [italicActive, setItalicActive] = useState(false)
  const [underlineActive, setUnderlineActive] = useState(false)
  const [highlightActive, setHighlightActive] = useState(false)

  useEffect(() => {
    const el = editorRef.current
    if (!el) return

    if (!initializedRef.current) {
      el.innerHTML = plainTextToEditorHtml(value)
      lastEmittedRef.current = value
      initializedRef.current = true
      return
    }

    if (value === lastEmittedRef.current) return
    el.innerHTML = plainTextToEditorHtml(value)
    lastEmittedRef.current = value
  }, [value])

  const emitChange = () => {
    const el = editorRef.current
    if (!el) return
    const html = sanitizeRichText(el.innerHTML)
    lastEmittedRef.current = html
    onChange(html)
  }

  const syncToolbar = () => {
    setBoldActive(document.queryCommandState('bold'))
    setItalicActive(document.queryCommandState('italic'))
    setUnderlineActive(document.queryCommandState('underline'))
    setHighlightActive(isHighlightActive())
  }

  const runCommand = (command: string, commandValue?: string) => {
    if (disabled) return
    editorRef.current?.focus()
    // hiliteColor нужен CSS; bold/italic — семантические <b>/<i>, иначе sanitize терял стили
    document.execCommand('styleWithCSS', false, command === 'hiliteColor' ? 'true' : 'false')
    document.execCommand(command, false, commandValue)
    emitChange()
    syncToolbar()
  }

  const handleHighlight = () => {
    runCommand('hiliteColor', isHighlightActive() ? 'transparent' : HIGHLIGHT_COLOR)
  }

  const lineHeight = 1.4375
  const minHeight = `${minRows * lineHeight}em`
  const maxHeight = `${maxRows * lineHeight}em`

  return (
    <FormControl fullWidth={fullWidth} disabled={disabled}>
      {label != null && label !== '' ? <FormLabel htmlFor={id}>{label}</FormLabel> : null}
      <Box
        sx={{
          border: 1,
          borderColor: 'divider',
          borderRadius: 1,
          overflow: 'hidden',
          bgcolor: 'background.paper',
          '&:focus-within': {
            borderColor: 'primary.main',
            borderWidth: 2,
            m: '-1px',
          },
        }}
      >
        <Stack
          direction='row'
          spacing={0.25}
          sx={{
            px: 0.5,
            py: 0.25,
            borderBottom: 1,
            borderColor: 'divider',
            bgcolor: 'action.hover',
          }}
        >
          <IconButton
            size='small'
            aria-label='Жирный'
            aria-pressed={boldActive}
            disabled={disabled}
            color={boldActive ? 'primary' : 'default'}
            onMouseDown={e => e.preventDefault()}
            onClick={() => runCommand('bold')}
          >
            <FormatBoldIcon fontSize='small' />
          </IconButton>
          <IconButton
            size='small'
            aria-label='Курсив'
            aria-pressed={italicActive}
            disabled={disabled}
            color={italicActive ? 'primary' : 'default'}
            onMouseDown={e => e.preventDefault()}
            onClick={() => runCommand('italic')}
          >
            <FormatItalicIcon fontSize='small' />
          </IconButton>
          <IconButton
            size='small'
            aria-label='Подчёркнутый'
            aria-pressed={underlineActive}
            disabled={disabled}
            color={underlineActive ? 'primary' : 'default'}
            onMouseDown={e => e.preventDefault()}
            onClick={() => runCommand('underline')}
          >
            <FormatUnderlinedIcon fontSize='small' />
          </IconButton>
          <IconButton
            size='small'
            aria-label='Выделить фон'
            aria-pressed={highlightActive}
            disabled={disabled}
            color={highlightActive ? 'primary' : 'default'}
            onMouseDown={e => e.preventDefault()}
            onClick={handleHighlight}
          >
            <HighlightIcon fontSize='small' />
          </IconButton>
        </Stack>
        <Box
          id={id}
          ref={editorRef}
          role='textbox'
          aria-multiline
          aria-describedby={helperText ? helperId : undefined}
          contentEditable={!disabled}
          suppressContentEditableWarning
          onInput={emitChange}
          onKeyUp={syncToolbar}
          onMouseUp={syncToolbar}
          onBlur={emitChange}
          sx={{
            px: 1.75,
            py: 1,
            minHeight,
            maxHeight,
            overflowY: 'auto',
            outline: 'none',
            typography: 'body2',
            lineHeight,
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-word',
            '& strong, & b': { fontWeight: 700 },
            '& em, & i': { fontStyle: 'italic' },
            '& u': { textDecoration: 'underline' },
            '& mark, & span[style*="background-color"]': {
              borderRadius: 0.5,
              px: 0.15,
            },
          }}
        />
      </Box>
      {helperText != null && helperText !== '' ? (
        <FormHelperText id={helperId} sx={{ m: 0, ml: 0.5 }}>
          {helperText}
        </FormHelperText>
      ) : null}
    </FormControl>
  )
}
